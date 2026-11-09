/** 법적 문서(개인정보처리방침·이용약관) 인앱 표시용 구조. 데이터는 `src/constants/legal.generated.ts` */

export type LegalDocumentId = 'privacy' | 'terms';

export interface LegalInline {
  text: string;
  bold?: boolean;
  /** 링크면 탭 시 외부 브라우저로 연다 */
  url?: string;
}

export type LegalBlock =
  | { type: 'heading'; level: 2 | 3; text: string }
  | { type: 'paragraph'; inlines: LegalInline[] }
  | { type: 'bullet'; inlines: LegalInline[] }
  | { type: 'note'; inlines: LegalInline[] };

export interface LegalDocument {
  id: LegalDocumentId;
  title: string;
  effectiveDate: string;
  /** 스토어 등록용 공개 URL (없으면 빈 문자열) */
  publicUrl: string;
  blocks: LegalBlock[];
}
