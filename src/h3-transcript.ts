export const participantCodePattern = /^P-[0-9A-F]{8}$/;
export const h3SessionPattern = /^H3-\d{3,37}$/;

export type H3TranscriptChoice = {
  participantId: string;
  itemId: string;
  saveTranscript: boolean;
  shareWithEvaluators: boolean;
};

export const emptyH3Choice: H3TranscriptChoice = {
  participantId: "", itemId: "", saveTranscript: false, shareWithEvaluators: false,
};
