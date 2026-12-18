import { useEffect, useRef } from 'react';

export const useProctoring = ({
  enabled,
  screenStream,
  cameraStream,
  micStream,
  onEvent,
  onStreamInterrupted,
}) => {
  const onEventRef = useRef(onEvent);
  const onInterruptedRef = useRef(onStreamInterrupted);

  onEventRef.current = onEvent;
  onInterruptedRef.current = onStreamInterrupted;

  useEffect(() => {
    if (!enabled) return undefined;

    const handleVisibilityChange = () => {
      if (document.hidden) {
        onEventRef.current?.('tab_hidden', 'Browser tab became hidden during interview.');
      }
    };

    const handleWindowBlur = () => {
      onEventRef.current?.('window_blur', 'Interview window lost focus.');
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('blur', handleWindowBlur);

    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('blur', handleWindowBlur);
    };
  }, [enabled]);

  useEffect(() => {
    if (!enabled) return undefined;

    const cleanups = [];

    const attachTrackListener = (stream, eventType, message) => {
      if (!stream) return;
      stream.getTracks().forEach((track) => {
        const handler = () => {
          onEventRef.current?.(eventType, message);
          onInterruptedRef.current?.(eventType, message);
        };
        track.addEventListener('ended', handler);
        cleanups.push(() => track.removeEventListener('ended', handler));
      });
    };

    attachTrackListener(
      screenStream,
      'screen_share_ended',
      'Screen sharing track ended mid-interview.'
    );
    attachTrackListener(
      cameraStream,
      'media_permission_revoked',
      'Camera video track ended mid-interview.'
    );
    attachTrackListener(
      micStream,
      'media_permission_revoked',
      'Microphone audio track ended mid-interview.'
    );

    return () => {
      cleanups.forEach((fn) => fn());
    };
  }, [enabled, screenStream, cameraStream, micStream]);
};
