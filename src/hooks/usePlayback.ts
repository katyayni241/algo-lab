import { useState, useEffect, useRef } from 'react';

export function usePlayback(totalSteps: number, defaultSpeed = 500) {
  const [currentStep, setCurrentStep] = useState<number>(0);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [speed, setSpeed] = useState<number>(defaultSpeed); // in ms
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // Stop playback if we reach the end of the timeline
  useEffect(() => {
    if (currentStep >= totalSteps - 1 && isPlaying) {
      setIsPlaying(false);
    }
  }, [currentStep, totalSteps, isPlaying]);

  // Handle playback timing interval
  useEffect(() => {
    if (isPlaying) {
      intervalRef.current = setInterval(() => {
        setCurrentStep((prev) => {
          if (prev < totalSteps - 1) {
            return prev + 1;
          } else {
            setIsPlaying(false);
            return prev;
          }
        });
      }, speed);
    } else if (intervalRef.current) {
      clearInterval(intervalRef.current);
    }

    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
      }
    };
  }, [isPlaying, speed, totalSteps]);

  const play = () => {
    if (totalSteps > 0) {
      if (currentStep >= totalSteps - 1) {
        setCurrentStep(0);
      }
      setIsPlaying(true);
    }
  };

  const pause = () => {
    setIsPlaying(false);
  };

  const next = () => {
    setIsPlaying(false);
    setCurrentStep((prev) => Math.min(totalSteps - 1, prev + 1));
  };

  const prev = () => {
    setIsPlaying(false);
    setCurrentStep((prev) => Math.max(0, prev - 1));
  };

  const reset = () => {
    setIsPlaying(false);
    setCurrentStep(0);
  };

  const setStep = (step: number) => {
    setIsPlaying(false);
    setCurrentStep(Math.max(0, Math.min(totalSteps - 1, step)));
  };

  return {
    currentStep,
    isPlaying,
    speed,
    play,
    pause,
    next,
    prev,
    reset,
    setStep,
    setSpeed,
    setIsPlaying
  };
}
