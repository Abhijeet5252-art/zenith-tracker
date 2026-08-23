import React from 'react';
import { WeeklyReportModal } from './WeeklyReportModal';
import { AppState } from '../types';

interface WeeklyReviewModalProps {
  isOpen: boolean;
  onClose: () => void;
  appState?: AppState;
  state?: AppState;
}

export const WeeklyReviewModal: React.FC<WeeklyReviewModalProps> = ({
  isOpen,
  onClose,
  appState,
  state,
}) => {
  const effectiveState = appState || state;
  if (!isOpen || !effectiveState) return null;

  return (
    <WeeklyReportModal
      isOpen={isOpen}
      onClose={onClose}
      appState={effectiveState}
    />
  );
};
