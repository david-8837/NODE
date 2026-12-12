/**
 * Standard QMK/VIA WebHID bridge. It speaks the stock VIA Raw HID commands only;
 * arbitrary profile JSON stays in the configurator's browser storage.
 */

import {
  VIA_USB_VENDOR_ID,
  VIA_USB_PRODUCT_ID,
  VIA_RAW_USAGE_PAGE,
  VIA_RAW_USAGE_ID,
  VIA_RAW_REPORT_SIZE,
  VIA_PROTOCOL_VERSION,
  VIA_COMMAND,
  VIA_KEYBOARD_VALUE,
  MP_HID_PREFIX,
  MP_CMD_GET_STATE,
  MP_CMD_SELECT_PROFILE,
  MP_CMD_SAVE_PROFILE,
  MP_CMD_SET_RGB,
  MP_CMD_SELECT_LAYER,
  MP_CMD_BOOTLOADER,
  MP_CMD_GET_RGB_EXT,
  MP_CMD_SET_RGB_EXT,
  MP_EVT_LAYER_STATE,
  MP_EVT_HOST_TRIGGER,
  MP_EVT_RGB_STATE,
  MP_EVT_MATRIX_STATE,
  MP_TRIG_BASE,
  MP_TRIG_MAX,
  MP_PROF_BASE,
  MP_PROF_MAX,
  MP_LAYER_CYCLE,
  MP_RGB_TOGG,
  MP_RGB_MODE,
  MP_RGB_SPDD,
  MP_RGB_SPDU,
  TRIGGER_SLOT_ORDER,
  KEY_SLOTS,
  keycodeForDevice,
  unsupportedActionWarning,
  actionToViaKeycode,
  type TriggerSlotId,
  type HardwareTriggerEvent,
  type HardwareMatrixEvent,
  type DeviceLayerStateEvent,
  type DeviceRgbStateEvent,
  type LayerRgbColor,
  type DeviceRgbConfig,
  type QmkViaStatus,
  type ViaAction,
  type HidDeviceLike,
  type HidApiLike,
  type HidInputReportEventLike,
  type PendingReport,
  type ViaConfiguration,
  type ViaKeymapSnapshotLayer,
  type ViaKeymapSnapshot,
  type BridgeResult,
} from './qmkViaProtocol';

export * from './qmkViaProtocol';

function toReportData(view: DataView): Uint8Array {
  return new Uint8Array(view.buffer, view.byteOffset, view.byteLength);
}

export class QmkViaBridge {
  private readonly hid?: HidApiLike;
  private readonly timeoutMs: number;
  private device: HidDeviceLike | null = null;
  private pending: PendingReport | null = null;
  private layerCount = 0;
  private lastTriggerSeq: number | null = null;
  private lastMatrixSeq: number | null = null;
  private status: QmkViaStatus;
  private cachedKeymapSnapshot: ViaKeymapSnapshot | null = null;
  private calibrationBackup: {
    layer: number;
    slots: Array<{ row: number; col: number; originalKeycode: number; triggerKeycode: number }>;
  } | null = null;
  private statusListeners = new Set<(status: QmkViaStatus) => void>();
  private eventListeners = new Set<(event: unknown) => void>();

  private readonly onInputReport = (event: Event) => {
    const report = event as HidInputReportEventLike;
    if (report.device !== this.device || report.reportId !== 0) return;
    const bytes = toReportData(report.data);

    // Asynchronous device-originated Raw HID events (layer changes & host action triggers)
    if (bytes[0] === MP_HID_PREFIX && bytes[1] === MP_EVT_LAYER_STATE) {
      const deviceActiveLayer = Math.min(5, Math.max(0, bytes[2] ?? 0));
      const activeProfileSlot = Math.min(3, Math.max(0, bytes[3] ?? 0));
      this.setStatus({
        ...this.status,
        deviceActiveLayer,
        activeProfileSlot,
      });
      this.emit({
        type: 'layer_state',
        deviceActiveLayer,
        activeProfileSlot,
      } satisfies DeviceLayerStateEvent);
      return;
    }

    // RGB edited on the device itself (FN keys / encoder). Adopt the firmware's
    // values so the editor stops showing stale settings and does not overwrite
    // them on the next sync.
    if (bytes[0] === MP_HID_PREFIX && bytes[1] === MP_EVT_RGB_STATE) {
      const parsed = this.parseDeviceStateReport(bytes);
      this.setStatus({ ...this.status, ...parsed });
      this.emit({ type: 'rgb_state', rgbConfig: parsed.rgbConfig } satisfies DeviceRgbStateEvent);
      return;
    }

    if (bytes[0] === MP_HID_PREFIX && bytes[1] === MP_EVT_HOST_TRIGGER) {
      const checksum = (bytes[0] ^ bytes[1] ^ bytes[2] ^ bytes[3] ^ bytes[4] ^ bytes[5] ^ bytes[6]) & 0xff;
      const slotIndex = bytes[5] ?? 0xff;
      if (bytes[7] === checksum && slotIndex < TRIGGER_SLOT_ORDER.length) {
        const seq = bytes[2] ?? 0;
        const pressed = bytes[6] === 1;
        // Deduplicate identical consecutive sequence + press state packets
        const dedupKey = (seq << 1) | (pressed ? 1 : 0);
        if (this.lastTriggerSeq !== dedupKey) {
          this.lastTriggerSeq = dedupKey;
          this.emit({
            type: 'hardware_trigger',
            seq,
            profileSlot: (bytes[3] ?? 0) & 0x03,
            layer: (bytes[4] ?? 0) & 0x07,
            slotIndex,
            slotId: TRIGGER_SLOT_ORDER[slotIndex],
            pressed,
          } satisfies HardwareTriggerEvent);
        }
      }
      return;
    }

    if (bytes[0] === MP_HID_PREFIX && bytes[1] === MP_EVT_MATRIX_STATE) {
      const checksum = (bytes[0] ^ bytes[1] ^ bytes[2] ^ bytes[3] ^ bytes[4] ^ bytes[5] ^ bytes[6]) & 0xff;
      const slotIndex = bytes[5] ?? 0xff;
      if (bytes[7] === checksum && slotIndex < TRIGGER_SLOT_ORDER.length) {
        const seq = bytes[2] ?? 0;
        const pressed = bytes[6] === 1;
        const dedupKey = (seq << 1) | (pressed ? 1 : 0);
        if (this.lastMatrixSeq !== dedupKey) {
          this.lastMatrixSeq = dedupKey;
          this.emit({
            type: 'matrix_state',
            seq,
            profileSlot: (bytes[3] ?? 0) & 0x03,
            layer: (bytes[4] ?? 0) & 0x07,
            slotIndex,
            slotId: TRIGGER_SLOT_ORDER[slotIndex],
            pressed,
          } satisfies HardwareMatrixEvent);
        }
      }
      return;
    }

    if (!this.pending) return;
    if (bytes[0] === VIA_COMMAND.unhandled) {
      this.pending.reject(new Error('The device does not support this VIA command'));
    } else if (bytes[0] === this.pending.commandId) {
      this.pending.resolve(Uint8Array.from(bytes));
    }
  };

  private readonly onHidDisconnect = (event: Event) => {
    const device = (event as Event & { device?: HidDeviceLike }).device;
    if (!device || device !== this.device) return;
    device.removeEventListener('inputreport', this.onInputReport);
    this.device = null;
    this.layerCount = 0;
    this.cachedKeymapSnapshot = null;
    this.calibrationBackup = null;
    this.lastTriggerSeq = null;
    this.lastMatrixSeq = null;
    this.pending?.reject(new Error('The QMK/VIA device disconnected'));
    this.pending = null;
    this.setStatus({ state: 'disconnected', error: 'The device was disconnected' });
    this.emit({ type: 'disconnect' });
  };

  constructor(hid?: HidApiLike, options: { timeoutMs?: number } = {}) {
    this.hid = hid;
    this.timeoutMs = options.timeoutMs ?? 1500;
    this.status = { state: hid ? 'disconnected' : 'unavailable' };
    this.hid?.addEventListener('disconnect', this.onHidDisconnect);
    // Re-plugging a previously authorised device must recover without a restart
    // or a fresh permission prompt. getStatus() only opens already-granted
    // devices, so this cannot trigger a browser chooser on its own.
    this.hid?.addEventListener('connect', this.onHidConnect);
  }

  private readonly onHidConnect = (event: Event) => {
    const device = (event as Event & { device?: HidDeviceLike }).device;
    if (!device || !this.isTarget(device)) return;
    if (this.device || this.status.state === 'connecting' || this.status.state === 'connected') return;
    void this.getStatus();
  };

  public onStatus(callback: (status: QmkViaStatus) => void): () => void {
    this.statusListeners.add(callback);
    return () => this.statusListeners.delete(callback);
  }

  public onEvent(callback: (event: unknown) => void): () => void {
    this.eventListeners.add(callback);
    return () => this.eventListeners.delete(callback);
  }

  public async getStatus(): Promise<QmkViaStatus> {
    if (!this.hid) {
      this.setStatus({ state: 'unavailable', error: 'WebHID is not available in this browser' });
      return this.status;
    }
    if (this.status.state === 'connected' && this.device) return this.status;
    if (this.status.state === 'connecting') return this.status;

    this.setStatus({ state: 'searching' });
    let devices: HidDeviceLike[];
    try {
      devices = await this.hid.getDevices();
    } catch (error) {
      // Do not let a stale silent scan overwrite a user-initiated permission flow.
      if (this.status.state === 'searching') {
        this.setStatus({ state: 'disconnected', error: this.errorMessage(error) });
      }
      return this.status;
    }

    // A user may start the permission flow while this silent scan is pending.
    if (this.status.state !== 'searching') return this.status;
    const device = devices.find((candidate) => this.isTarget(candidate));
    if (!device) {
      this.setStatus({ state: 'disconnected' });
      return this.status;
    }

    try {
      await this.openDevice(device);
    } catch (error) {
      if (this.isStatusState('connecting')) {
        await new Promise((resolve) => setTimeout(resolve, 150));
        try {
          if (this.isTarget(device)) await this.openDevice(device);
        } catch {
          this.setStatus({ state: 'disconnected', error: this.errorMessage(error) });
        }
      }
    }
    return this.status;
  }

  /** Must be called from a user gesture because WebHID prompts for permission. */
  public async connect(): Promise<QmkViaStatus> {
    if (!this.hid) {
      this.setStatus({ state: 'unavailable', error: 'Use a WebHID-capable browser over HTTPS or localhost' });
      return this.status;
    }
    if (this.device && this.status.state === 'connected') return this.status;
    if (this.status.state === 'connecting') return this.status;

    this.setStatus({ state: 'connecting' });
    try {
      const devices = await this.hid.requestDevice({
        filters: [{
          vendorId: VIA_USB_VENDOR_ID,
          productId: VIA_USB_PRODUCT_ID,
          usagePage: VIA_RAW_USAGE_PAGE,
          usage: VIA_RAW_USAGE_ID,
        }],
      });
      const device = devices.find((candidate) => this.isTarget(candidate));
      if (!device) {
        this.setStatus({ state: 'disconnected' });
        return this.status;
      }
      await this.openDevice(device);
    } catch (error) {
      this.setStatus({ state: 'disconnected', error: this.errorMessage(error) });
    }
    return this.status;
  }

  public async disconnect(): Promise<void> {
    const device = this.device;
    this.device = null;
    this.layerCount = 0;
    this.cachedKeymapSnapshot = null;
    this.calibrationBackup = null;
    this.lastTriggerSeq = null;
    this.lastMatrixSeq = null;
    this.pending?.reject(new Error('The QMK/VIA device was disconnected by the user'));
    this.pending = null;
    if (device) {
      device.removeEventListener('inputreport', this.onInputReport);
      try {
        if (device.opened) await device.close();
      } catch {}
    }
    this.setStatus({ state: 'disconnected' });
    this.emit({ type: 'disconnect' });
  }

  /**
   * These command names are local renderer APIs, not firmware commands.
   * Reads and restores use the stock VIA keycode/encoder reports plus optional
   * Micro Pad 0xFD extension commands for 4-profile slots, layer telemetry, and RGB.
   */
  public async request(request: {
    cmd?: string;
    config?: ViaConfiguration;
    snapshot?: ViaKeymapSnapshot;
    profileSlot?: number;
    saveCurrentProfile?: boolean;
    rgbConfig?: DeviceRgbConfig;
    /** Target layer for select_layer (0-based). */
    layer?: number;
    /** Whether calibration key-lock mode is enabled. */
    enabled?: boolean;
  }): Promise<BridgeResult> {
    if (
      ![
        'set_config',
        'get_config',
        'restore_config',
        'select_profile',
        'save_profile',
        'get_device_state',
        'set_rgb_config',
        'select_layer',
        'set_calibration_mode',
        'enter_bootloader',
      ].includes(request?.cmd ?? '')
    ) {
      return { ok: false, error: 'Unsupported QMK/VIA request' };
    }
    if (!this.device || this.status.state !== 'connected') {
      return { ok: false, error: 'No QMK/VIA device is connected' };
    }

    if (request.cmd === 'enter_bootloader') {
      try {
        await this.exchange(new Uint8Array([MP_HID_PREFIX, MP_CMD_BOOTLOADER]));
      } catch {
        // Device reboots immediately into RP2040 BOOTSEL, which may close the HID handle.
      }
      return { ok: true };
    }

    if (request.cmd === 'get_device_state') {
      try {
        const res = await this.exchange(new Uint8Array([MP_HID_PREFIX, MP_CMD_GET_STATE]));
        const parsed = this.parseDeviceStateReport(res);
        if ((res[4] ?? 4) > 4) {
          try {
            const ext = await this.exchange(new Uint8Array([MP_HID_PREFIX, MP_CMD_GET_RGB_EXT]));
            if (ext[0] === MP_HID_PREFIX && ext[1] === MP_CMD_GET_RGB_EXT) {
              this.mergeExtendedRgbReport(parsed.rgbConfig, ext);
            }
          } catch {
            // Older firmware without MP_CMD_GET_RGB_EXT falls back to default colors for layers 5-6.
          }
        }
        this.setStatus({ ...this.status, ...parsed });
        return { ok: true, ...parsed };
      } catch (error) {
        return { ok: false, error: this.errorMessage(error) };
      }
    }

    if (request.cmd === 'select_layer') {
      const layer = Number(request.layer);
      if (!Number.isInteger(layer) || layer < 0 || layer >= 6) {
        return { ok: false, error: 'Layer must be between 0 and 5' };
      }
      try {
        const res = await this.exchange(new Uint8Array([MP_HID_PREFIX, MP_CMD_SELECT_LAYER, layer]));
        // The firmware answers with the layer it actually settled on. Callers must
        // use this confirmed value rather than the requested one.
        const parsed = this.parseDeviceStateReport(res);
        this.setStatus({ ...this.status, ...parsed });
        this.emit({
          type: 'layer_state',
          deviceActiveLayer: parsed.deviceActiveLayer,
          activeProfileSlot: parsed.activeProfileSlot,
        } satisfies DeviceLayerStateEvent);
        return { ok: true, ...parsed, requestedLayer: layer, confirmed: parsed.deviceActiveLayer === layer };
      } catch (error) {
        return { ok: false, error: this.errorMessage(error) };
      }
    }

    if (request.cmd === 'select_profile') {
      const slot = Number(request.profileSlot ?? 0);
      if (!Number.isInteger(slot) || slot < 0 || slot >= 4) {
        return { ok: false, error: 'Profile slot must be between 0 and 3' };
      }
      try {
        const res = await this.exchange(new Uint8Array([
          MP_HID_PREFIX,
          MP_CMD_SELECT_PROFILE,
          slot,
          request.saveCurrentProfile !== false ? 1 : 0,
        ]));
        const activeProfileSlot = Math.min(3, Math.max(0, res[2] ?? slot));
        const deviceActiveLayer = Math.min(5, Math.max(0, res[3] ?? (this.status.deviceActiveLayer ?? 0)));
        this.cachedKeymapSnapshot = null;
        this.calibrationBackup = null;
        this.setStatus({ ...this.status, activeProfileSlot, deviceActiveLayer });
        return { ok: true, activeProfileSlot, deviceActiveLayer };
      } catch (error) {
        return { ok: false, error: this.errorMessage(error) };
      }
    }

    if (request.cmd === 'save_profile') {
      const slot = Number(request.profileSlot ?? 0);
      if (!Number.isInteger(slot) || slot < 0 || slot >= 4) {
        return { ok: false, error: 'Profile slot must be between 0 and 3' };
      }
      try {
        const res = await this.exchange(new Uint8Array([
          MP_HID_PREFIX,
          MP_CMD_SAVE_PROFILE,
          slot,
        ]));
        const activeProfileSlot = Math.min(3, Math.max(0, res[2] ?? slot));
        const deviceActiveLayer = Math.min(5, Math.max(0, res[3] ?? (this.status.deviceActiveLayer ?? 0)));
        this.cachedKeymapSnapshot = null;
        this.calibrationBackup = null;
        this.setStatus({ ...this.status, activeProfileSlot, deviceActiveLayer });
        return { ok: true, activeProfileSlot, deviceActiveLayer };
      } catch (error) {
        return { ok: false, error: this.errorMessage(error) };
      }
    }

    if (request.cmd === 'set_rgb_config') {
      const cfg = request.rgbConfig;
      if (!cfg || !Array.isArray(cfg.layerColors) || (cfg.layerColors.length !== 4 && cfg.layerColors.length !== 6)) {
        return { ok: false, error: 'Invalid RGB configuration payload' };
      }
      try {
        const packet = new Uint8Array(24);
        packet[0] = MP_HID_PREFIX;
        packet[1] = MP_CMD_SET_RGB;
        packet[2] = cfg.persist ? 1 : 0;
        packet[3] = cfg.enabled ? 1 : 0;
        for (let i = 0; i < 4; i++) {
          const color = cfg.layerColors[i];
          packet[4 + i * 3 + 0] = Math.max(0, Math.min(255, Math.round(color.r)));
          packet[4 + i * 3 + 1] = Math.max(0, Math.min(255, Math.round(color.g)));
          packet[4 + i * 3 + 2] = Math.max(0, Math.min(255, Math.round(color.b)));
          const mode = cfg.layerModes?.[i];
          packet[16 + i] = Number.isInteger(mode) && mode! >= 0 && mode! <= 3
            ? mode!
            : (cfg.enabled ? 1 : 0);
          const speed = cfg.layerSpeeds?.[i];
          packet[20 + i] = Number.isFinite(speed)
            ? Math.max(0, Math.min(100, Math.round(speed!)))
            : 50;
        }
        await this.exchange(packet);
        if (cfg.layerColors.length >= 6 && (this.status.layerCount ?? 6) > 4) {
          const extPacket = new Uint8Array(14);
          extPacket[0] = MP_HID_PREFIX;
          extPacket[1] = MP_CMD_SET_RGB_EXT;
          extPacket[2] = cfg.persist ? 1 : 0;
          extPacket[3] = cfg.enabled ? 1 : 0;
          for (let i = 4; i < 6; i++) {
            const idx = i - 4;
            const color = cfg.layerColors[i];
            extPacket[4 + idx * 3 + 0] = Math.max(0, Math.min(255, Math.round(color.r)));
            extPacket[4 + idx * 3 + 1] = Math.max(0, Math.min(255, Math.round(color.g)));
            extPacket[4 + idx * 3 + 2] = Math.max(0, Math.min(255, Math.round(color.b)));
            const mode = cfg.layerModes?.[i];
            extPacket[10 + idx] = Number.isInteger(mode) && mode! >= 0 && mode! <= 3
              ? mode!
              : (cfg.enabled ? 1 : 0);
            const speed = cfg.layerSpeeds?.[i];
            extPacket[12 + idx] = Number.isFinite(speed)
              ? Math.max(0, Math.min(100, Math.round(speed!)))
              : 50;
          }
          try {
            await this.exchange(extPacket);
          } catch {
            // Older 4-layer firmware ignores extended RGB packets.
          }
        }
        this.setStatus({ ...this.status, rgbConfig: cfg });
        return { ok: true, rgbConfig: cfg };
      } catch (error) {
        return { ok: false, error: this.errorMessage(error) };
      }
    }

    if (request.cmd === 'set_calibration_mode') {
      try {
        if (request.enabled) {
          const maxLayer = Math.max(1, this.layerCount || (this.status.layerCount ?? 6)) - 1;
          const targetLayer = Math.max(
            0,
            Math.min(
              maxLayer,
              Number.isInteger(request.layer) ? request.layer! : (this.status.deviceActiveLayer ?? 0)
            )
          );
          if (this.calibrationBackup && this.calibrationBackup.layer !== targetLayer) {
            for (const entry of this.calibrationBackup.slots) {
              if (entry.originalKeycode !== entry.triggerKeycode) {
                await this.setKeycode(this.calibrationBackup.layer, entry.row, entry.col, entry.originalKeycode);
              }
            }
            this.calibrationBackup = null;
          }
          if (!this.calibrationBackup) {
            const cachedLayer = this.cachedKeymapSnapshot?.layers[targetLayer];
            const slots: Array<{ row: number; col: number; originalKeycode: number; triggerKeycode: number }> = [];
            for (let i = 0; i < KEY_SLOTS.length; i++) {
              const [slotName, row, col] = KEY_SLOTS[i];
              const originalKeycode = cachedLayer
                ? cachedLayer.keys[slotName]
                : await this.readKeycode(targetLayer, row, col);
              const triggerKeycode = MP_TRIG_BASE | ((targetLayer & 0x07) << 4) | i;
              slots.push({ row, col, originalKeycode, triggerKeycode });
              if (originalKeycode !== triggerKeycode) {
                await this.setKeycode(targetLayer, row, col, triggerKeycode);
              }
            }
            const pressOrig = cachedLayer
              ? cachedLayer.enc.press
              : await this.readKeycode(targetLayer, 3, 0);
            const pressTrig = MP_TRIG_BASE | ((targetLayer & 0x07) << 4) | 10;
            slots.push({ row: 3, col: 0, originalKeycode: pressOrig, triggerKeycode: pressTrig });
            if (pressOrig !== pressTrig) {
              await this.setKeycode(targetLayer, 3, 0, pressTrig);
            }
            this.calibrationBackup = { layer: targetLayer, slots };
          }
        } else if (this.calibrationBackup) {
          const backup = this.calibrationBackup;
          this.calibrationBackup = null;
          for (const entry of backup.slots) {
            if (entry.originalKeycode !== entry.triggerKeycode) {
              await this.setKeycode(backup.layer, entry.row, entry.col, entry.originalKeycode);
            }
          }
        }
        return { ok: true };
      } catch (error) {
        return { ok: false, error: this.errorMessage(error) };
      }
    }

    if (request.cmd === 'get_config' || request.cmd === 'restore_config') {
      try {
        const layerCount = await this.readLayerCount();
        if (request.cmd === 'get_config') {
          const snapshot = await this.readDeviceKeymap(layerCount);
          return {
            ok: true,
            layerCount,
            snapshot,
            warnings: layerCount > 8
              ? [`Device has ${layerCount} layers; the snapshot includes only the first 8`]
              : [],
          };
        }
        const restored = await this.restoreDeviceKeymap(request.snapshot, layerCount);
        this.cachedKeymapSnapshot = null;
        return {
          ok: true,
          layerCount,
          changedMappings: restored.changedMappings,
          warnings: restored.warnings,
        };
      } catch (error) {
        return { ok: false, error: this.errorMessage(error) };
      }
    }

    if (
      request.config?.version !== 1 ||
      !Array.isArray(request.config.layers) ||
      request.config.layers.length < 1
    ) {
      return { ok: false, error: 'Invalid configurator keymap payload' };
    }

    const warnings: string[] = [];
    this.calibrationBackup = null;
    try {
      const reportedLayers = this.layerCount > 0 ? this.layerCount : await this.readLayerCount();
      const configuredLayers = request.config.layers.length;
      // A profile owns the entire device image. SAVE_PROFILE copies *every* layer
      // and slot of the live keymap into the profile's EEPROM slot, so anything
      // left over from the previously active profile would be captured into this
      // one and then reappear on later switches. Write every device layer and
      // clear slots this profile does not define (KC_NO) so switching is exact.
      const layersToWrite = Math.min(reportedLayers, 8);
      if (configuredLayers > reportedLayers) {
        warnings.push(`Device supports ${reportedLayers} layers; extra profile layers were not synced`);
      } else if (configuredLayers < layersToWrite) {
        warnings.push(`This profile defines ${configuredLayers} of ${layersToWrite} device layers; the remaining layers were cleared so the previous profile cannot leak into it`);
      }
      if (configuredLayers > 8) {
        warnings.push('The configurator supports at most 8 profile layers; higher profile layers were not synced');
      }
      if (reportedLayers > 8) {
        warnings.push('The configurator supports at most 8 layers; higher device layers were left unchanged');
      }

      const cachedLayers =
        this.cachedKeymapSnapshot &&
        this.cachedKeymapSnapshot.layerCount === reportedLayers &&
        this.cachedKeymapSnapshot.layers.length >= layersToWrite
          ? this.cachedKeymapSnapshot.layers
          : null;
      const nextCachedLayers = cachedLayers
        ? cachedLayers
        : ([] as ViaKeymapSnapshot['layers']);

      for (let layer = 0; layer < layersToWrite; layer++) {
        const layerConfig = request.config.layers[layer];
        const usable = !!layerConfig && typeof layerConfig === 'object';
        if (layerConfig !== undefined && !usable) {
          warnings.push(`Layer ${layer + 1} was invalid and was cleared`);
        }
        // Layers past the end of the profile are written as empty rather than
        // skipped, so the pad cannot keep firing the old profile's assignments.
        const layerKeys = usable && layerConfig.keys && typeof layerConfig.keys === 'object'
          ? layerConfig.keys
          : {};
        const layerEnc = usable && layerConfig.enc && typeof layerConfig.enc === 'object'
          ? layerConfig.enc
          : {};

        const cachedLayer = cachedLayers ? cachedLayers[layer] : null;
        const nextLayerKeys: Record<string, number> = cachedLayer ? cachedLayer.keys : {};
        const nextLayerEnc = cachedLayer ? cachedLayer.enc : { ccw: 0, cw: 0, press: 0 };

        for (const [slot, row, col] of KEY_SLOTS) {
          const action = Object.hasOwn(layerKeys, slot) ? layerKeys[slot] : undefined;
          const keycode = keycodeForDevice(action, reportedLayers);
          if (keycode === null) {
            warnings.push(unsupportedActionWarning(layer + 1, slot.toUpperCase(), action, reportedLayers));
            if (!cachedLayer) nextLayerKeys[slot] = await this.readKeycode(layer, row, col);
            continue;
          }
          const current = cachedLayer ? cachedLayer.keys[slot] : await this.readKeycode(layer, row, col);
          if (current !== keycode) await this.setKeycode(layer, row, col, keycode);
          nextLayerKeys[slot] = keycode;
        }

        {
          const pressAction = Object.hasOwn(layerEnc, 'press') ? layerEnc.press : undefined;
          const pressKeycode = keycodeForDevice(pressAction, reportedLayers);
          if (pressKeycode === null) {
            warnings.push(unsupportedActionWarning(layer + 1, 'encoder press', pressAction, reportedLayers));
            if (!cachedLayer) nextLayerEnc.press = await this.readKeycode(layer, 3, 0);
          } else {
            const current = cachedLayer ? cachedLayer.enc.press : await this.readKeycode(layer, 3, 0);
            if (current !== pressKeycode) await this.setKeycode(layer, 3, 0, pressKeycode);
            nextLayerEnc.press = pressKeycode;
          }
        }

        for (const direction of [
          { name: 'ccw', clockwise: false },
          { name: 'cw', clockwise: true },
        ] as const) {
          const action = Object.hasOwn(layerEnc, direction.name) ? layerEnc[direction.name] : undefined;
          const keycode = keycodeForDevice(action, reportedLayers);
          if (keycode === null) {
            warnings.push(unsupportedActionWarning(
              layer + 1,
              `encoder ${direction.name.toUpperCase()}`,
              action,
              reportedLayers
            ));
            if (!cachedLayer) nextLayerEnc[direction.name] = await this.readEncoder(layer, direction.clockwise);
            continue;
          }
          const current = cachedLayer
            ? cachedLayer.enc[direction.name]
            : await this.readEncoder(layer, direction.clockwise);
          if (current !== keycode) await this.setEncoder(layer, direction.clockwise, keycode);
          nextLayerEnc[direction.name] = keycode;
        }

        if (!cachedLayers) {
          nextCachedLayers.push({ keys: nextLayerKeys, enc: nextLayerEnc });
        }
      }

      if (!cachedLayers && nextCachedLayers.length === layersToWrite) {
        this.cachedKeymapSnapshot = {
          protocolVersion: VIA_PROTOCOL_VERSION,
          layerCount: reportedLayers,
          capturedLayerCount: layersToWrite,
          layers: nextCachedLayers,
        };
      }

      if (
        request.profileSlot !== undefined &&
        Number.isInteger(request.profileSlot) &&
        request.profileSlot >= 0 &&
        request.profileSlot < 4
      ) {
        try {
          await this.exchange(new Uint8Array([
            MP_HID_PREFIX,
            MP_CMD_SAVE_PROFILE,
            request.profileSlot,
          ]));
          this.setStatus({ ...this.status, activeProfileSlot: request.profileSlot });
        } catch {
          // Stock VIA firmware without the 0xFD extension still retains the active keymap in EEPROM.
        }
      }

      return { ok: true, warnings, layerCount: reportedLayers };
    } catch (error) {
      return { ok: false, error: this.errorMessage(error), warnings };
    }
  }

  /**
   * VIA cannot return profile JSON. Report no device file so the renderer keeps
   * its already-loaded browser profile and performs the initial keymap sync.
   */
  public async getFile(name: string): Promise<{ ok: false; error: string }> {
    if (name !== 'app_state') return { ok: false, error: 'Unsupported local profile file' };
    return { ok: false, error: 'Full profiles are stored in this browser; VIA stores keymaps only' };
  }

  /** The renderer already persists the same profile state to cm2.state.v2. */
  public async putFile(name: string, text: string): Promise<BridgeResult> {
    if (name !== 'app_state' || typeof text !== 'string' || text.length > 2 * 1024 * 1024) {
      return { ok: false, error: 'Invalid local profile state' };
    }
    try {
      const state = JSON.parse(text);
      if (state?.v !== 1 || !Array.isArray(state.profiles)) {
        return { ok: false, error: 'Invalid local profile state' };
      }
      if (typeof localStorage !== 'undefined') localStorage.setItem('cm2.state.v2', text);
      return { ok: true, localOnly: true };
    } catch (error) {
      return { ok: false, error: this.errorMessage(error) };
    }
  }

  private isTarget(device: HidDeviceLike): boolean {
    const hasViaRawCollection = device.collections?.some(
      (collection) => collection.usagePage === VIA_RAW_USAGE_PAGE && collection.usage === VIA_RAW_USAGE_ID
    );
    return device.vendorId === VIA_USB_VENDOR_ID &&
      device.productId === VIA_USB_PRODUCT_ID &&
      (hasViaRawCollection ?? true);
  }

  private async openDevice(device: HidDeviceLike): Promise<void> {
    if (this.device === device && this.status.state === 'connected') return;
    this.setStatus({ state: 'connecting' });
    if (!device.opened) await device.open();
    this.device = device;
    device.addEventListener('inputreport', this.onInputReport);

    try {
      const versionReport = await this.exchange(new Uint8Array([VIA_COMMAND.getProtocolVersion]));
      if (versionReport.length < 3) throw new Error('Invalid VIA protocol-version response');
      const version = (versionReport[1] << 8) | versionReport[2];
      if (version !== VIA_PROTOCOL_VERSION) {
        throw new Error(`Unsupported VIA protocol ${version}; expected ${VIA_PROTOCOL_VERSION}`);
      }

      this.layerCount = await this.readLayerCount();
      let firmware = 'QMK/VIA';
      try {
        const firmwareReport = await this.exchange(new Uint8Array([
          VIA_COMMAND.getKeyboardValue,
          VIA_KEYBOARD_VALUE.firmwareVersion,
        ]));
        const value = new DataView(
          firmwareReport.buffer,
          firmwareReport.byteOffset + 2,
          Math.min(4, firmwareReport.byteLength - 2)
        ).getUint32(0, false);
        if (value) firmware = `VIA ${value.toString(16).padStart(8, '0')}`;
      } catch {
        // The protocol version and layer-count handshake are sufficient to connect.
      }

      let initialState: {
        deviceActiveLayer?: number;
        activeProfileSlot?: number;
        rgbConfig?: DeviceRgbConfig;
      } = {};
      try {
        const stateReport = await this.exchange(new Uint8Array([MP_HID_PREFIX, MP_CMD_GET_STATE]));
        // Only genuine Micro Pad firmware sets MP_MAX_LAYERS (byte 4) and MP_MAX_PROFILES (byte 5).
        if ((stateReport[4] ?? 0) >= 1 && (stateReport[5] ?? 0) >= 1) {
          initialState = this.parseDeviceStateReport(stateReport);
        }
      } catch {
        // Stock VIA firmware without the 0xFD extension remains fully supported.
      }

      this.setStatus({
        state: 'connected',
        device: device.productName || 'Grid Macro 1',
        fw: firmware,
        path: `VIA ${this.layerCount} layers`,
        layerCount: this.layerCount,
        ...initialState,
      });
      this.emit({ type: 'connect', device: device.productName || 'Grid Macro 1' });
    } catch (error) {
      device.removeEventListener('inputreport', this.onInputReport);
      this.device = null;
      this.layerCount = 0;
      try {
        if (device.opened) await device.close();
      } catch {}
      throw error;
    }
  }

  private async readDeviceKeymap(layerCount: number): Promise<ViaKeymapSnapshot> {
    const capturedLayerCount = Math.min(layerCount, 8);
    const layers: ViaKeymapSnapshotLayer[] = [];
    for (let layer = 0; layer < capturedLayerCount; layer += 1) {
      const keys: Record<string, number> = {};
      for (const [slot, row, col] of KEY_SLOTS) {
        keys[slot] = await this.readKeycode(layer, row, col);
      }
      layers.push({
        keys,
        enc: {
          ccw: await this.readEncoder(layer, false),
          cw: await this.readEncoder(layer, true),
          press: await this.readKeycode(layer, 3, 0),
        },
      });
    }
    const snapshot: ViaKeymapSnapshot = {
      protocolVersion: VIA_PROTOCOL_VERSION,
      layerCount,
      capturedLayerCount,
      layers,
    };
    this.cachedKeymapSnapshot = snapshot;
    return snapshot;
  }

  private async restoreDeviceKeymap(
    candidate: ViaKeymapSnapshot | undefined,
    deviceLayerCount: number,
  ): Promise<{ changedMappings: number; warnings: string[] }> {
    const snapshot = this.validateKeymapSnapshot(candidate);
    const warnings: string[] = [];
    const layersToRestore = Math.min(snapshot.capturedLayerCount, deviceLayerCount, 8);
    if (snapshot.layerCount !== deviceLayerCount) {
      warnings.push(`Backup captured ${snapshot.layerCount} layers; this device has ${deviceLayerCount}. Only ${layersToRestore} common layers can be restored`);
    }
    if (deviceLayerCount > 8 || snapshot.capturedLayerCount < snapshot.layerCount) {
      warnings.push('This tool supports at most 8 layers; higher device layers were left unchanged');
    }

    let changedMappings = 0;
    for (let layer = 0; layer < layersToRestore; layer += 1) {
      const source = snapshot.layers[layer];
      for (const [slot, row, col] of KEY_SLOTS) {
        const keycode = source.keys[slot];
        const current = await this.readKeycode(layer, row, col);
        if (current !== keycode) {
          await this.setKeycode(layer, row, col, keycode);
          changedMappings += 1;
        }
      }
      for (const direction of [
        { name: 'ccw', clockwise: false },
        { name: 'cw', clockwise: true },
      ] as const) {
        const keycode = source.enc[direction.name];
        const current = await this.readEncoder(layer, direction.clockwise);
        if (current !== keycode) {
          await this.setEncoder(layer, direction.clockwise, keycode);
          changedMappings += 1;
        }
      }
      const currentPress = await this.readKeycode(layer, 3, 0);
      if (currentPress !== source.enc.press) {
        await this.setKeycode(layer, 3, 0, source.enc.press);
        changedMappings += 1;
      }
    }
    return { changedMappings, warnings };
  }

  private validateKeymapSnapshot(candidate: unknown): ViaKeymapSnapshot {
    if (candidate === null || typeof candidate !== 'object' || Array.isArray(candidate)) {
      throw new Error('Invalid device keymap backup');
    }
    const snapshot = candidate as Partial<ViaKeymapSnapshot>;
    if (
      snapshot.protocolVersion !== VIA_PROTOCOL_VERSION ||
      !Number.isInteger(snapshot.layerCount) ||
      (snapshot.layerCount as number) < 1 ||
      (snapshot.layerCount as number) > 32 ||
      !Number.isInteger(snapshot.capturedLayerCount) ||
      snapshot.capturedLayerCount !== Math.min(snapshot.layerCount as number, 8) ||
      !Array.isArray(snapshot.layers) ||
      snapshot.layers.length !== snapshot.capturedLayerCount
    ) {
      throw new Error('Invalid or incomplete device keymap backup');
    }
    for (const layer of snapshot.layers) {
      if (
        layer === null || typeof layer !== 'object' || Array.isArray(layer) ||
        layer.keys === null || typeof layer.keys !== 'object' || Array.isArray(layer.keys) ||
        layer.enc === null || typeof layer.enc !== 'object' || Array.isArray(layer.enc)
      ) {
        throw new Error('Invalid device keymap backup layer');
      }
      for (const [slot] of KEY_SLOTS) {
        const keycode = layer.keys[slot];
        if (!Number.isInteger(keycode) || keycode < 0 || keycode > 0xffff) {
          throw new Error(`Invalid backup keycode for ${slot}`);
        }
      }
      for (const direction of ['ccw', 'cw', 'press'] as const) {
        const keycode = layer.enc[direction];
        if (!Number.isInteger(keycode) || keycode < 0 || keycode > 0xffff) {
          throw new Error(`Invalid backup encoder ${direction.toUpperCase()} keycode`);
        }
      }
    }
    return snapshot as ViaKeymapSnapshot;
  }

  private async readLayerCount(): Promise<number> {
    const response = await this.exchange(new Uint8Array([VIA_COMMAND.getDynamicLayerCount]));
    if (response.length < 2) throw new Error('Invalid VIA layer-count response');
    const count = response[1];
    if (!Number.isInteger(count) || count < 1 || count > 32) {
      throw new Error(`Invalid VIA dynamic layer count: ${count}`);
    }
    return count;
  }

  private async readKeycode(layer: number, row: number, col: number): Promise<number> {
    const response = await this.exchange(new Uint8Array([
      VIA_COMMAND.getDynamicKeycode,
      layer,
      row,
      col,
    ]));
    if (response.length < 6) throw new Error('Invalid VIA keycode response');
    return (response[4] << 8) | response[5];
  }

  private async readEncoder(layer: number, clockwise: boolean): Promise<number> {
    const response = await this.exchange(new Uint8Array([
      VIA_COMMAND.getDynamicEncoder,
      layer,
      0, // one encoder on this board
      clockwise ? 1 : 0,
    ]));
    if (response.length < 6) throw new Error('Invalid VIA encoder response');
    return (response[4] << 8) | response[5];
  }

  private async setKeycode(layer: number, row: number, col: number, keycode: number): Promise<void> {
    await this.exchange(new Uint8Array([
      VIA_COMMAND.setDynamicKeycode,
      layer,
      row,
      col,
      (keycode >> 8) & 0xff,
      keycode & 0xff,
    ]));
  }

  private async setEncoder(layer: number, clockwise: boolean, keycode: number): Promise<void> {
    await this.exchange(new Uint8Array([
      VIA_COMMAND.setDynamicEncoder,
      layer,
      0, // one encoder on this board
      clockwise ? 1 : 0,
      (keycode >> 8) & 0xff,
      keycode & 0xff,
    ]));
  }

  private async exchange(command: Uint8Array): Promise<Uint8Array> {
    const device = this.device;
    if (!device || !device.opened) throw new Error('QMK/VIA device is not open');
    if (this.pending) throw new Error('A VIA Raw HID report is already in flight');
    if (command.length > VIA_RAW_REPORT_SIZE) throw new Error('VIA command exceeds Raw HID report size');

    const report = new Uint8Array(VIA_RAW_REPORT_SIZE);
    report.set(command);
    let timer: ReturnType<typeof setTimeout> | undefined;
    let rejectResponse: ((error: Error) => void) | undefined;
    const response = new Promise<Uint8Array>((resolve, reject) => {
      this.pending = { commandId: command[0], resolve, reject };
      rejectResponse = reject;
      timer = setTimeout(() => reject(new Error(`Timed out waiting for VIA command 0x${command[0].toString(16)}`)), this.timeoutMs);
    });

    try {
      try {
        await device.sendReport(0, report);
      } catch (error) {
        rejectResponse?.(error instanceof Error ? error : new Error(String(error)));
      }
      return await response;
    } finally {
      if (timer !== undefined) clearTimeout(timer);
      this.pending = null;
    }
  }

  private isStatusState(state: QmkViaStatus['state']): boolean {
    return this.status.state === state;
  }

  private setStatus(status: QmkViaStatus): void {
    this.status = status;
    for (const listener of this.statusListeners) listener(status);
  }

  private emit(event: unknown): void {
    for (const listener of this.eventListeners) listener(event);
  }

  private mergeExtendedRgbReport(rgbConfig: DeviceRgbConfig, ext: Uint8Array): void {
    const defaultMode = rgbConfig.enabled ? 1 : 0;
    const parseMode = (value: number | undefined) =>
      value !== undefined && value <= 3 ? value : defaultMode;
    const parseSpeed = (value: number | undefined) =>
      value !== undefined && value <= 100 ? value : 50;
    const fallbackColors = [
      { r: 139, g: 92, b: 246 },
      { r: 6, g: 182, b: 212 },
    ];
    for (let idx = 0; idx < 2; idx++) {
      const layerIdx = 4 + idx;
      rgbConfig.layerColors[layerIdx] = {
        r: ext[2 + idx * 3 + 0] ?? fallbackColors[idx].r,
        g: ext[2 + idx * 3 + 1] ?? fallbackColors[idx].g,
        b: ext[2 + idx * 3 + 2] ?? fallbackColors[idx].b,
      };
      if (rgbConfig.layerModes) {
        rgbConfig.layerModes[layerIdx] = parseMode(ext[8 + idx]);
      }
      if (rgbConfig.layerSpeeds) {
        rgbConfig.layerSpeeds[layerIdx] = parseSpeed(ext[10 + idx]);
      }
    }
  }

  private parseDeviceStateReport(res: Uint8Array): {
    deviceActiveLayer: number;
    activeProfileSlot: number;
    rgbConfig: DeviceRgbConfig;
  } {
    const deviceActiveLayer = Math.min(5, Math.max(0, res[2] ?? 0));
    const activeProfileSlot = Math.min(3, Math.max(0, res[3] ?? 0));
    const enabled = (res[6] ?? 1) !== 0;
    const defaultMode = enabled ? 1 : 0;
    const parseMode = (value: number | undefined) =>
      value !== undefined && value <= 3 ? value : defaultMode;
    const parseSpeed = (value: number | undefined) =>
      value !== undefined && value <= 100 ? value : 50;

    const rgbConfig: DeviceRgbConfig = {
      enabled,
      layerColors: [
        { r: res[7] ?? 0, g: res[8] ?? 81, b: res[9] ?? 255 },
        { r: res[10] ?? 16, g: res[11] ?? 185, b: res[12] ?? 129 },
        { r: res[13] ?? 245, g: res[14] ?? 158, b: res[15] ?? 11 },
        { r: res[16] ?? 225, g: res[17] ?? 29, b: res[18] ?? 72 },
        { r: 139, g: 92, b: 246 },
        { r: 6, g: 182, b: 212 },
      ],
      layerModes: [
        parseMode(res[19]),
        parseMode(res[20]),
        parseMode(res[21]),
        parseMode(res[22]),
        defaultMode,
        defaultMode,
      ],
      layerSpeeds: [
        parseSpeed(res[23]),
        parseSpeed(res[24]),
        parseSpeed(res[25]),
        parseSpeed(res[26]),
        50,
        50,
      ],
    };
    return { deviceActiveLayer, activeProfileSlot, rgbConfig };
  }

  private errorMessage(error: unknown): string {
    return error instanceof Error ? error.message : String(error);
  }
}

export function installQmkViaBridge(target: Window = window): QmkViaBridge {
  const existing = (target as Window & { macropad?: QmkViaBridge }).macropad;
  if (existing) return existing;
  const hid = (target.navigator as Navigator & { hid?: HidApiLike }).hid;
  const bridge = new QmkViaBridge(hid);
  (target as Window & { macropad?: QmkViaBridge }).macropad = bridge;
  return bridge;
}

declare global {
  interface Window {
    macropad?: QmkViaBridge;
  }
}

if (typeof window !== 'undefined') installQmkViaBridge(window);
