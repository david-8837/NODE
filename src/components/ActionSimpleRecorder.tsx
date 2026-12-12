import React from 'react';
import { openSupportLink } from '../appSettings';

export interface ActionSimpleRecorderProps {
  actionRecordingStatus: 'idle' | 'recording' | 'confirmed';
  setActionRecordingStatus: React.Dispatch<
    React.SetStateAction<'idle' | 'recording' | 'confirmed'>
  >;
  actionTokens: { id: string; label: string; kind: 'text' | 'modifier' | 'special' }[];
  showToast: (msg: string) => void;
}

function ActionTokenPills({
  tokens,
}: {
  tokens: { id: string; label: string; kind: 'text' | 'modifier' | 'special' }[];
}) {
  return (
    <>
      {tokens.map((tok, idx) => (
        <React.Fragment key={tok.id}>
          {idx > 0 && (
            <span className="text-[11px] text-[#444444] font-medium select-none">
              +
            </span>
          )}
          <span
            className={`h-[25px] min-w-[25px] px-[9px] rounded-full text-[10.5px] font-medium flex items-center justify-center border ${
              tok.kind === 'modifier'
                ? 'action-token-modifier bg-[#dcfce7] border-[#45a11c] text-[#2d6a18]'
                : 'action-token-special bg-[#e9d5ff] border-[#9333ea] text-[#7e22ce]'
            }`}
          >
            {tok.label}
          </span>
        </React.Fragment>
      ))}
    </>
  );
}

export function ActionSimpleRecorder({
  actionRecordingStatus,
  setActionRecordingStatus,
  actionTokens,
  showToast,
}: ActionSimpleRecorderProps) {
  return (
    <div className="flex-1 flex flex-col">
      {/* Interactive Key Recording Area */}
      {actionRecordingStatus === 'idle' ? (
        <button
          type="button"
          onClick={() => {
            if (document.activeElement instanceof HTMLElement) {
              document.activeElement.blur();
            }
            setActionRecordingStatus('recording');
          }}
          className="action-recorder-trigger w-full min-h-[48px] rounded-[14px] bg-[#e2e2e2] hover:bg-[#dcdcdc] px-[14px] py-[12px] flex items-center justify-center text-[11px] text-[#555555] mb-[12px] transition-colors cursor-pointer shrink-0"
        >
          Click here to start creating an action
        </button>
      ) : actionRecordingStatus === 'recording' ? (
        <div
          onClick={() => {
            if (document.activeElement instanceof HTMLElement) {
              document.activeElement.blur();
            }
          }}
          className={`w-full rounded-[14px] bg-[#e2e2e2] px-[12px] py-[10px] mb-[12px] shrink-0 transition-all ${
            actionTokens.length > 0
              ? 'min-h-[76px] flex flex-col justify-between gap-[8px]'
              : 'min-h-[48px] flex items-center justify-end'
          }`}
        >
          {actionTokens.length > 0 && (
            <div className="flex flex-wrap items-center gap-[6px]">
              <ActionTokenPills tokens={actionTokens} />
            </div>
          )}

          <div className="flex justify-end w-full">
            <button
              type="button"
              disabled={actionTokens.length === 0}
              onClick={(e) => {
                e.stopPropagation();
                if (actionTokens.length === 0) return;
                setActionRecordingStatus('confirmed');
              }}
              className={`h-[26px] px-[12px] rounded-full text-[10.5px] font-medium transition-colors ${
                actionTokens.length > 0
                  ? 'bg-white text-[#333333] hover:bg-[#0051ff] hover:text-white shadow-[0_1px_2px_rgba(0,0,0,0.05)] cursor-pointer'
                  : 'bg-[#d5d5d5] text-[#a6a6a6] cursor-default'
              }`}
            >
              Confirm
            </button>
          </div>
        </div>
      ) : (
        /* Confirmed state */
        <div
          onClick={() => {
            if (document.activeElement instanceof HTMLElement) {
              document.activeElement.blur();
            }
            setActionRecordingStatus('recording');
          }}
          title="Click to edit key sequence"
          className="action-recorder-trigger w-full min-h-[48px] rounded-[14px] bg-[#e2e2e2] hover:bg-[#dcdcdc] px-[12px] py-[10px] mb-[12px] flex flex-wrap items-center gap-[6px] shrink-0 transition-colors cursor-pointer"
        >
          <ActionTokenPills tokens={actionTokens} />
        </div>
      )}

      {/* Dashed Hint Box */}
      <div className="flex-1 min-h-[230px] rounded-[20px] border border-dashed border-[#cfcfcf] px-[24px] py-[18px] flex flex-col justify-between">
        <div>
          <h4 className="text-[14.5px] font-semibold text-[#555555] mb-[8px]">
            Hint
          </h4>
          <p className="text-[10.5px] leading-[1.38] text-[#666666] mb-[8px]">
            Press key combination or a phrase to make an action, such as:
          </p>
          <ul className="list-disc pl-[16px] text-[10.5px] leading-[1.42] text-[#666666] mb-[10px] space-y-[2px]">
            <li>Shortcuts → Ctrl/Cmd + C for copy;</li>
            <li>
              Text prompt → “Hello” + Enter key to record text or a phrase.
            </li>
          </ul>
          <p className="text-[10.5px] leading-[1.38] text-[#666666] mb-[10px]">
            Some keys may not be captured during recording because another app is using them.
          </p>
          <p className="text-[10.5px] leading-[1.38] text-[#666666]">
            Use advance mode to add delays, choose keys manually, or insert missed keys.
          </p>
        </div>

        <button
          onClick={() =>
            void openSupportLink('actions').then((result) => {
              if (!result.ok) showToast(result.error || 'Could not open the Actions guide');
            })
          }
          className="mt-[14px] text-[10.5px] text-[#5c5c5c] underline underline-offset-2 hover:text-black text-center cursor-pointer"
        >
          Discover more about Actions
        </button>
      </div>
    </div>
  );
}
