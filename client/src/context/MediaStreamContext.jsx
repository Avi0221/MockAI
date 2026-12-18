import { createContext, useContext, useState, useCallback, useRef } from 'react';

const MediaStreamContext = createContext(null);

export const MediaStreamProvider = ({ children }) => {
  const [cameraStream, setCameraStreamState] = useState(null);
  const [micStream, setMicStreamState] = useState(null);
  const [screenStream, setScreenStreamState] = useState(null);

  const streamsRef = useRef({ camera: null, mic: null, screen: null });

  const stopStream = (stream) => {
    if (stream) {
      stream.getTracks().forEach((track) => {
        try {
          track.stop();
        } catch {
          // ignore
        }
      });
    }
  };

  const setCameraStream = useCallback((stream) => {
    if (streamsRef.current.camera && streamsRef.current.camera !== stream) {
      stopStream(streamsRef.current.camera);
    }
    streamsRef.current.camera = stream;
    setCameraStreamState(stream);
  }, []);

  const setMicStream = useCallback((stream) => {
    if (streamsRef.current.mic && streamsRef.current.mic !== stream) {
      stopStream(streamsRef.current.mic);
    }
    streamsRef.current.mic = stream;
    setMicStreamState(stream);
  }, []);

  const setScreenStream = useCallback((stream) => {
    if (streamsRef.current.screen && streamsRef.current.screen !== stream) {
      stopStream(streamsRef.current.screen);
    }
    streamsRef.current.screen = stream;
    setScreenStreamState(stream);
  }, []);

  const stopAllStreams = useCallback(() => {
    stopStream(streamsRef.current.camera);
    stopStream(streamsRef.current.mic);
    stopStream(streamsRef.current.screen);
    streamsRef.current = { camera: null, mic: null, screen: null };
    setCameraStreamState(null);
    setMicStreamState(null);
    setScreenStreamState(null);
  }, []);

  const hasAllActiveMedia = Boolean(
    cameraStream &&
      cameraStream.getVideoTracks().some((t) => t.readyState === 'live') &&
      micStream &&
      micStream.getAudioTracks().some((t) => t.readyState === 'live') &&
      screenStream &&
      screenStream.getVideoTracks().some((t) => t.readyState === 'live')
  );

  return (
    <MediaStreamContext.Provider
      value={{
        cameraStream,
        micStream,
        screenStream,
        setCameraStream,
        setMicStream,
        setScreenStream,
        stopAllStreams,
        hasAllActiveMedia,
      }}
    >
      {children}
    </MediaStreamContext.Provider>
  );
};

export const useMediaStreams = () => {
  const ctx = useContext(MediaStreamContext);
  if (!ctx) throw new Error('useMediaStreams must be used inside MediaStreamProvider');
  return ctx;
};
