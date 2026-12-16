// 자동 생성 파일 — 직접 수정하지 마세요.
// 원본: docs/legal/config.json + docs/legal/*.template.md → `node scripts/build-legal-docs.mjs`
import type { LegalDocument, LegalDocumentId } from '@/types/legal';

/** 개인정보 보호책임자·문의 이메일 (docs/legal/config.json `contactEmail`) */
export const LEGAL_CONTACT_EMAIL = "ksyong1990@gmail.com";

/** 개발자 웹사이트 (GitHub Pages) */
export const LEGAL_SITE_URL = "https://yksoon.github.io/";

export const LEGAL_EFFECTIVE_DATE = "2026년 12월 16일";

export const LEGAL_DOCUMENTS: Record<LegalDocumentId, LegalDocument> = {
  "privacy": {
    "id": "privacy",
    "title": "개인정보처리방침",
    "effectiveDate": "2026년 12월 16일",
    "publicUrl": "https://yksoon.github.io/privacy.html",
    "blocks": [
      {
        "type": "paragraph",
        "inlines": [
          {
            "text": "리셋데이(ResetDay)(이하 \"앱\")을 개발·운영하는 개인 개발자 YKSoon(이하 \"개발자\")는 「개인정보 보호법」 등 관련 법령을 준수하며, 이용자의 개인정보를 소중히 다룹니다. 이 방침은 앱이 어떤 정보를 어떻게 다루는지 알려드리기 위해 작성되었습니다."
          }
        ]
      },
      {
        "type": "note",
        "inlines": [
          {
            "text": "요약: 리셋데이는 회원가입이 없고, 이용자가 입력한 소모품 데이터를 개발자의 서버로 보내지 않습니다. 모든 데이터는 이용자의 기기 안에만 저장됩니다. 다만 소모품 목록 하단·구독 목록 하단·소모품·구독 추가 화면 하단·설정 화면 상단의 배너 광고(맞춤형 광고 포함)를 위해 Google AdMob이 일부 기기 정보를 자동으로 수집할 수 있습니다."
          }
        ]
      },
      {
        "type": "heading",
        "level": 2,
        "text": "제1조 (회원가입 및 개인정보 수집 원칙)"
      },
      {
        "type": "bullet",
        "inlines": [
          {
            "text": "앱은 회원가입·로그인 기능이 없으며, 이름·전화번호·이메일 주소 등 이용자를 직접 식별하는 정보를 요구하거나 수집하지 않습니다."
          }
        ]
      },
      {
        "type": "bullet",
        "inlines": [
          {
            "text": "개발자는 별도의 서버나 데이터베이스를 운영하지 않으므로, 이용자가 앱에 입력한 정보를 개발자가 열람하거나 보관할 수 없습니다."
          }
        ]
      },
      {
        "type": "heading",
        "level": 2,
        "text": "제2조 (기기 내부에만 저장되는 정보)"
      },
      {
        "type": "paragraph",
        "inlines": [
          {
            "text": "앱은 기능 제공을 위해 아래 정보를 "
          },
          {
            "text": "이용자의 기기 내부 저장소(AsyncStorage)에만",
            "bold": true
          },
          {
            "text": " 저장합니다. 이 정보는 외부 서버로 전송되지 않습니다."
          }
        ]
      },
      {
        "type": "bullet",
        "inlines": [
          {
            "text": "소모품 목록: 품목명, 카테고리, 아이콘, 교체 주기, 마지막 교체일, 다음 교체일, 이용자가 직접 입력한 구매 링크"
          }
        ]
      },
      {
        "type": "bullet",
        "inlines": [
          {
            "text": "구독 정보(이용자가 직접 입력한 경우에만): 구독 서비스명, 결제 금액·통화, 결제 주기(월·연), 다음 결제일, 무료 체험 종료일, 관리 페이지 링크"
          }
        ]
      },
      {
        "type": "bullet",
        "inlines": [
          {
            "text": "앱은 결제 정보(카드 번호 등)를 받지 않으며, 결제·해지는 Apple 또는 Google의 구독 관리 화면에서 이루어집니다. 이 구독 정보는 갱신 알림과 월 구독료 합계 표시에만 쓰입니다."
          }
        ]
      },
      {
        "type": "bullet",
        "inlines": [
          {
            "text": "앱 설정: 화면 테마, 목록 보기 방식, 알림 사용 여부·알림 시점·알림 시각"
          }
        ]
      },
      {
        "type": "bullet",
        "inlines": [
          {
            "text": "기기에 예약된 로컬 알림의 식별값"
          }
        ]
      },
      {
        "type": "bullet",
        "inlines": [
          {
            "text": "제휴 링크 설정 캐시(공개된 설정 파일의 사본이며 이용자 정보는 포함되지 않음)"
          }
        ]
      },
      {
        "type": "heading",
        "level": 2,
        "text": "제3조 (보유 기간 및 파기)"
      },
      {
        "type": "bullet",
        "inlines": [
          {
            "text": "위 정보는 이용자가 앱 안에서 직접 수정·삭제하거나 앱을 삭제할 때까지 기기에 보관됩니다."
          }
        ]
      },
      {
        "type": "bullet",
        "inlines": [
          {
            "text": "앱을 삭제하면 기기에 저장된 데이터와 예약된 알림이 모두 함께 삭제되어 완전히 파기됩니다.",
            "bold": true
          }
        ]
      },
      {
        "type": "bullet",
        "inlines": [
          {
            "text": "이용자가 기기의 iCloud 백업 또는 Google 백업을 켜 둔 경우, 앱 데이터가 해당 운영체제의 백업에 포함될 수 있습니다. 이 백업은 Apple 또는 Google의 정책에 따라 관리되며, 이용자가 기기·계정 설정에서 직접 삭제할 수 있습니다."
          }
        ]
      },
      {
        "type": "bullet",
        "inlines": [
          {
            "text": "설정 화면의 \"데이터 백업 및 복원\" 기능으로 만든 백업 코드(JSON)는 이용자가 직접 복사·공유하는 것이며, 개발자에게 전송되지 않습니다. 이용자가 보관한 백업 코드의 관리 책임은 이용자에게 있습니다."
          }
        ]
      },
      {
        "type": "heading",
        "level": 2,
        "text": "제4조 (제3자 서비스: Google AdMob 광고)"
      },
      {
        "type": "paragraph",
        "inlines": [
          {
            "text": "앱은 무료로 제공되며, 소모품 목록 하단, 구독 목록 하단, 소모품·구독 추가 화면 하단, 설정 화면 상단에 "
          },
          {
            "text": "배너 광고(맞춤형 광고 포함)",
            "bold": true
          },
          {
            "text": "를 보여주기 위해 Google LLC가 제공하는 "
          },
          {
            "text": "Google AdMob",
            "bold": true
          },
          {
            "text": "을 사용합니다. 전면 광고나 보상형 광고는 사용하지 않습니다. 광고를 요청하고 표시하는 과정에서 아래 정보가 "
          },
          {
            "text": "Google에 의해 자동으로 수집·이용",
            "bold": true
          },
          {
            "text": "될 수 있습니다. 개발자는 이 정보를 직접 수집하거나 열람하지 않습니다."
          }
        ]
      },
      {
        "type": "bullet",
        "inlines": [
          {
            "text": "수집될 수 있는 항목: Android 광고 ID(AAID), IP 주소, 기기 모델·운영체제 버전·언어 등 기기 정보, 광고 노출·클릭 기록, 앱 충돌 로그 및 성능 등 진단 데이터, EEA·영국·스위스 이용자의 광고 동의 상태(TC 문자열)"
          }
        ]
      },
      {
        "type": "bullet",
        "inlines": [
          {
            "text": "이용 목적: 관심사 기반 맞춤형 광고 제공, 광고 제공 및 성과 측정, 부정 클릭·사기 방지, 서비스 분석 및 개선"
          }
        ]
      },
      {
        "type": "bullet",
        "inlines": [
          {
            "text": "처리 주체: Google LLC"
          }
        ]
      },
      {
        "type": "bullet",
        "inlines": [
          {
            "text": "보유 기간: Google의 개인정보처리방침에 따름"
          }
        ]
      },
      {
        "type": "bullet",
        "inlines": [
          {
            "text": "Google 개인정보처리방침: "
          },
          {
            "text": "https://policies.google.com/privacy",
            "url": "https://policies.google.com/privacy"
          }
        ]
      },
      {
        "type": "bullet",
        "inlines": [
          {
            "text": "Google의 광고 데이터 이용 방식: "
          },
          {
            "text": "https://policies.google.com/technologies/partner-sites",
            "url": "https://policies.google.com/technologies/partner-sites"
          }
        ]
      },
      {
        "type": "paragraph",
        "inlines": [
          {
            "text": "앱은 Google이 이용자의 관심사에 기반한 "
          },
          {
            "text": "맞춤형 광고",
            "bold": true
          },
          {
            "text": "를 표시하도록 허용합니다. Android에서는 광고 ID(AAID)·기기 정보·IP 주소·광고 상호작용이 맞춤형 광고 목적으로 Google에 처리될 수 있습니다. iOS에서는 ATT 권한을 요청하지 않으므로 광고 식별자(IDFA)에 접근하지 않으며, Google이 IDFA 없이 제공하는 범위에서 광고가 표시됩니다. 개발자는 이 정보를 직접 수집·열람하지 않습니다."
          }
        ]
      },
      {
        "type": "paragraph",
        "inlines": [
          {
            "text": "유럽경제지역(EEA)·영국·스위스 이용자에게는 Google UMP(사용자 메시지 플랫폼) 동의 화면을 표시합니다. 동의 여부(TC 문자열)는 기기에 저장되며, 설정 > 광고 개인정보 옵션에서 언제든 변경할 수 있습니다. 이 동의 정보는 Google이 처리합니다(처리 주체: Google LLC). 동의하지 않은 경우 맞춤형 광고 대신 비맞춤형 광고가 표시됩니다."
          }
        ]
      },
      {
        "type": "heading",
        "level": 3,
        "text": "개인정보의 국외 이전"
      },
      {
        "type": "paragraph",
        "inlines": [
          {
            "text": "AdMob 이용 과정에서 위 정보가 국외로 이전될 수 있습니다."
          }
        ]
      },
      {
        "type": "bullet",
        "inlines": [
          {
            "text": "이전받는 자: Google LLC (문의: "
          },
          {
            "text": "https://support.google.com/policies",
            "url": "https://support.google.com/policies"
          },
          {
            "text": ")"
          }
        ]
      },
      {
        "type": "bullet",
        "inlines": [
          {
            "text": "이전되는 국가: 미국 등 Google이 데이터 센터를 운영하는 국가"
          }
        ]
      },
      {
        "type": "bullet",
        "inlines": [
          {
            "text": "이전 일시 및 방법: 앱에서 광고를 요청·표시할 때 네트워크를 통해 전송"
          }
        ]
      },
      {
        "type": "bullet",
        "inlines": [
          {
            "text": "이전 항목·목적·보유 기간: 위 제4조 내용과 같음"
          }
        ]
      },
      {
        "type": "bullet",
        "inlines": [
          {
            "text": "거부 방법: 아래 \"맞춤형 광고 추적 제한 방법\"에 따라 광고 추적을 제한할 수 있으며, 광고 관련 정보의 전송을 완전히 원하지 않는 경우 앱 이용을 중단하고 삭제할 수 있습니다."
          }
        ]
      },
      {
        "type": "heading",
        "level": 3,
        "text": "맞춤형 광고 추적 제한 방법"
      },
      {
        "type": "bullet",
        "inlines": [
          {
            "text": "iPhone·iPad:",
            "bold": true
          },
          {
            "text": " 설정 > 개인정보 보호 및 보안 > 추적 에서 \"앱이 추적을 요청하도록 허용\"을 끄면 모든 앱의 광고 식별자(IDFA) 접근이 막힙니다. 리셋데이는 추적 권한을 요청하지 않으므로 이 앱은 목록에 별도로 나타나지 않을 수 있습니다."
          }
        ]
      },
      {
        "type": "bullet",
        "inlines": [
          {
            "text": "Android:",
            "bold": true
          },
          {
            "text": " 설정 > Google > 모든 서비스 > 광고 (기기·OS 버전에 따라 '설정 > 개인정보 보호 > 광고')에서 '광고 ID 삭제' 또는 '맞춤 광고 사용 안함'을 선택합니다."
          }
        ]
      },
      {
        "type": "bullet",
        "inlines": [
          {
            "text": "공통:",
            "bold": true
          },
          {
            "text": " Google 광고 설정("
          },
          {
            "text": "https://adssettings.google.com",
            "url": "https://adssettings.google.com"
          },
          {
            "text": ")에서 맞춤형 광고를 끌 수 있습니다."
          }
        ]
      },
      {
        "type": "bullet",
        "inlines": [
          {
            "text": "맞춤형 광고를 거부해도 "
          },
          {
            "text": "비맞춤형 광고는 계속 표시됩니다.",
            "bold": true
          },
          {
            "text": " 광고 표시 자체가 없어지지는 않습니다. 광고 관련 정보의 전송을 완전히 원하지 않는 경우 앱 이용을 중단하고 삭제할 수 있습니다."
          }
        ]
      },
      {
        "type": "heading",
        "level": 2,
        "text": "제5조 (앱 접근 권한)"
      },
      {
        "type": "bullet",
        "inlines": [
          {
            "text": "알림(선택): 소모품 교체일 전후에 "
          },
          {
            "text": "기기 안에서 직접 예약되는 로컬 알림",
            "bold": true
          },
          {
            "text": "을 보내는 데에만 사용합니다. 원격 푸시 서버를 사용하지 않으며, 알림 내용이 외부로 전송되지 않습니다. 권한을 허용하지 않아도 알림 외의 기능은 모두 이용할 수 있고, 기기 설정에서 언제든 변경할 수 있습니다."
          }
        ]
      },
      {
        "type": "bullet",
        "inlines": [
          {
            "text": "클립보드: 이용자가 \"복사하기\"·\"붙여넣기\" 버튼을 누를 때 백업 코드를 복사하거나 읽고, 구매 버튼을 누를 때 쿠팡 앱에서 검색할 수 있도록 품목명을 복사합니다. 이용자의 동작 없이 클립보드를 읽지 않습니다."
          }
        ]
      },
      {
        "type": "bullet",
        "inlines": [
          {
            "text": "인터넷: 아래 제6조의 통신과 광고 표시에만 사용합니다."
          }
        ]
      },
      {
        "type": "heading",
        "level": 2,
        "text": "제6조 (앱이 수행하는 네트워크 통신)"
      },
      {
        "type": "paragraph",
        "inlines": [
          {
            "text": "앱은 이용자 데이터를 전송하지 않지만, 아래 기능을 위해 인터넷에 접속합니다."
          }
        ]
      },
      {
        "type": "bullet",
        "inlines": [
          {
            "text": "제휴 링크 설정 읽기: 앱을 실행할 때 GitHub에 공개된 설정 파일(구매 링크 목록) 1건을 읽기 전용으로 내려받습니다. 이 요청에는 이용자 데이터가 포함되지 않으며, 일반적인 웹 접속과 같이 GitHub가 접속 IP 등 기술 정보를 처리할 수 있습니다."
          }
        ]
      },
      {
        "type": "bullet",
        "inlines": [
          {
            "text": "구독 관리 페이지 열기: 이용자가 구독 항목에서 '관리·해지 페이지 열기'를 누르면 이용자가 지정한 관리 페이지 주소, 또는 Apple(구독 관리 페이지) / Google Play(구독 관리 페이지)를 엽니다. 이동한 이후에는 해당 서비스의 개인정보처리방침이 적용됩니다."
          }
        ]
      },
      {
        "type": "bullet",
        "inlines": [
          {
            "text": "구매 링크 열기: 이용자가 구매 버튼을 누르면 쿠팡 파트너스 링크를 확인하기 위해 쿠팡 서버에 요청하고, 쿠팡 앱 또는 웹 브라우저로 이동합니다. 이때 쿠팡이 접속 정보와 제휴 추적용 쿠키를 처리할 수 있으며, 이동한 이후에는 쿠팡의 개인정보처리방침이 적용됩니다."
          }
        ]
      },
      {
        "type": "heading",
        "level": 2,
        "text": "제7조 (자동 수집 장치의 설치·운영 및 거부)"
      },
      {
        "type": "bullet",
        "inlines": [
          {
            "text": "앱 자체는 이용자를 추적하기 위한 쿠키나 분석 도구를 사용하지 않습니다."
          }
        ]
      },
      {
        "type": "bullet",
        "inlines": [
          {
            "text": "다만 제4조의 Google AdMob은 광고 식별자를, 제6조의 쿠팡 링크는 제휴 추적용 쿠키를 사용할 수 있습니다. 이용자는 제4조의 방법으로 광고 추적을 제한할 수 있습니다."
          }
        ]
      },
      {
        "type": "heading",
        "level": 2,
        "text": "제8조 (아동의 개인정보)"
      },
      {
        "type": "paragraph",
        "inlines": [
          {
            "text": "앱은 만 14세 미만 아동을 주요 대상으로 하지 않으며, 아동의 개인정보를 의도적으로 수집하지 않습니다."
          }
        ]
      },
      {
        "type": "heading",
        "level": 2,
        "text": "제9조 (이용자의 권리와 행사 방법)"
      },
      {
        "type": "bullet",
        "inlines": [
          {
            "text": "이용자는 앱 안에서 언제든지 저장된 소모품 정보를 직접 조회·수정·삭제할 수 있습니다."
          }
        ]
      },
      {
        "type": "bullet",
        "inlines": [
          {
            "text": "모든 데이터를 삭제하려면 앱을 삭제하면 됩니다."
          }
        ]
      },
      {
        "type": "bullet",
        "inlines": [
          {
            "text": "Google이 처리하는 광고 관련 정보는 제4조의 방법 또는 Google 계정 설정을 통해 관리할 수 있습니다."
          }
        ]
      },
      {
        "type": "bullet",
        "inlines": [
          {
            "text": "개발자는 이용자를 식별할 수 있는 정보를 보유하지 않으므로, 개발자를 통해 개별 데이터를 열람·삭제해 드릴 수는 없습니다. 궁금한 점은 아래 문의처로 연락해 주세요."
          }
        ]
      },
      {
        "type": "heading",
        "level": 2,
        "text": "제10조 (개인정보의 안전성 확보 조치)"
      },
      {
        "type": "bullet",
        "inlines": [
          {
            "text": "앱 데이터는 운영체제가 앱별로 분리해 보호하는 저장 공간(샌드박스)에 저장되어 다른 앱이 접근할 수 없습니다."
          }
        ]
      },
      {
        "type": "bullet",
        "inlines": [
          {
            "text": "개발자는 이용자 데이터를 수집·저장하는 서버를 운영하지 않아, 서버 해킹 등으로 인한 유출 위험이 없습니다."
          }
        ]
      },
      {
        "type": "heading",
        "level": 2,
        "text": "제11조 (개인정보 보호책임자 및 문의처)"
      },
      {
        "type": "bullet",
        "inlines": [
          {
            "text": "개인정보 보호책임자: YKSoon"
          }
        ]
      },
      {
        "type": "bullet",
        "inlines": [
          {
            "text": "이메일: ksyong1990@gmail.com"
          }
        ]
      },
      {
        "type": "paragraph",
        "inlines": [
          {
            "text": "개인정보 침해에 대한 신고나 상담이 필요한 경우 아래 기관에 문의할 수 있습니다."
          }
        ]
      },
      {
        "type": "bullet",
        "inlines": [
          {
            "text": "개인정보침해신고센터: (국번 없이) 118 / "
          },
          {
            "text": "https://privacy.kisa.or.kr",
            "url": "https://privacy.kisa.or.kr"
          }
        ]
      },
      {
        "type": "bullet",
        "inlines": [
          {
            "text": "개인정보분쟁조정위원회: 1833-6972 / "
          },
          {
            "text": "https://www.kopico.go.kr",
            "url": "https://www.kopico.go.kr"
          }
        ]
      },
      {
        "type": "bullet",
        "inlines": [
          {
            "text": "대검찰청 사이버수사과: (국번 없이) 1301"
          }
        ]
      },
      {
        "type": "bullet",
        "inlines": [
          {
            "text": "경찰청 사이버수사국: (국번 없이) 182"
          }
        ]
      },
      {
        "type": "heading",
        "level": 2,
        "text": "제12조 (방침의 변경)"
      },
      {
        "type": "paragraph",
        "inlines": [
          {
            "text": "이 개인정보처리방침의 내용이 추가·삭제·수정되는 경우, 시행 7일 전부터 앱 업데이트 또는 이 문서를 통해 알려드립니다. 이용자의 권리에 중요한 변경이 있는 경우에는 30일 전에 알려드립니다."
          }
        ]
      },
      {
        "type": "bullet",
        "inlines": [
          {
            "text": "시행일: 2026년 12월 16일"
          }
        ]
      }
    ]
  },
  "terms": {
    "id": "terms",
    "title": "서비스 이용약관",
    "effectiveDate": "2026년 12월 16일",
    "publicUrl": "https://yksoon.github.io/terms.html",
    "blocks": [
      {
        "type": "heading",
        "level": 2,
        "text": "제1조 (목적)"
      },
      {
        "type": "paragraph",
        "inlines": [
          {
            "text": "이 약관은 개인 개발자 YKSoon(이하 \"개발자\")가 제공하는 모바일 앱 리셋데이(ResetDay)(이하 \"앱\" 또는 \"서비스\")의 이용 조건과 절차, 개발자와 이용자의 권리·의무 및 책임 사항을 정하는 것을 목적으로 합니다."
          }
        ]
      },
      {
        "type": "heading",
        "level": 2,
        "text": "제2조 (용어의 정의)"
      },
      {
        "type": "bullet",
        "inlines": [
          {
            "text": "\"이용자\"란 이 약관에 따라 앱을 내려받아 이용하는 사람을 말합니다."
          }
        ]
      },
      {
        "type": "bullet",
        "inlines": [
          {
            "text": "\"소모품\"이란 칫솔, 샤워기 필터, 정수기 필터, 에어컨 필터, 자동차 와이퍼 등 주기적으로 교체가 필요한 생활 물품을 말합니다."
          }
        ]
      },
      {
        "type": "bullet",
        "inlines": [
          {
            "text": "\"외부 쇼핑몰\"이란 쿠팡 등 앱이 아닌 제3자가 운영하는 온라인 상거래 서비스를 말합니다."
          }
        ]
      },
      {
        "type": "heading",
        "level": 2,
        "text": "제3조 (약관의 효력 및 변경)"
      },
      {
        "type": "bullet",
        "inlines": [
          {
            "text": "이 약관은 앱 안의 설정 화면과 스토어에 게시된 링크를 통해 공개되며, 이용자가 앱을 설치·이용함으로써 효력이 발생합니다."
          }
        ]
      },
      {
        "type": "bullet",
        "inlines": [
          {
            "text": "개발자는 관련 법령을 위반하지 않는 범위에서 약관을 변경할 수 있습니다. 변경 시 시행일과 변경 사유를 명시하여 시행 7일 전(이용자에게 불리한 변경은 30일 전)부터 앱 또는 이 문서를 통해 알립니다."
          }
        ]
      },
      {
        "type": "bullet",
        "inlines": [
          {
            "text": "이용자가 변경된 약관에 동의하지 않는 경우 앱 이용을 중단하고 삭제할 수 있습니다."
          }
        ]
      },
      {
        "type": "heading",
        "level": 2,
        "text": "제4조 (서비스의 내용)"
      },
      {
        "type": "paragraph",
        "inlines": [
          {
            "text": "앱은 생활 소모품의 교체 주기를 계산하고 로컬 알림을 제공하는 "
          },
          {
            "text": "무료 유틸리티 서비스",
            "bold": true
          },
          {
            "text": "로, 다음 기능을 제공합니다."
          }
        ]
      },
      {
        "type": "bullet",
        "inlines": [
          {
            "text": "소모품 등록·수정·삭제 및 추천 교체 주기 프리셋 제공"
          }
        ]
      },
      {
        "type": "bullet",
        "inlines": [
          {
            "text": "마지막 교체일과 교체 주기를 기준으로 한 다음 교체일(D-Day) 계산"
          }
        ]
      },
      {
        "type": "bullet",
        "inlines": [
          {
            "text": "기기 안에서 예약되는 교체일 로컬 알림"
          }
        ]
      },
      {
        "type": "bullet",
        "inlines": [
          {
            "text": "정기 구독 관리: 월·연 주기 구독의 다음 결제일·금액·무료 체험 종료일을 이용자가 직접 입력해 기록하고, 갱신일·무료 체험 종료 전 로컬 알림을 제공 (구독료 합계는 참고용 환산 값)"
          }
        ]
      },
      {
        "type": "bullet",
        "inlines": [
          {
            "text": "데이터 백업 코드(JSON) 내보내기 및 복원"
          }
        ]
      },
      {
        "type": "bullet",
        "inlines": [
          {
            "text": "외부 쇼핑몰의 상품 구매 페이지로 이동하는 링크"
          }
        ]
      },
      {
        "type": "heading",
        "level": 2,
        "text": "제5조 (서비스의 이용)"
      },
      {
        "type": "bullet",
        "inlines": [
          {
            "text": "앱은 회원가입 없이 이용할 수 있으며, 이용료를 받지 않습니다. 단, 데이터 통신 요금은 이용자가 가입한 통신사 요금제에 따라 이용자가 부담합니다."
          }
        ]
      },
      {
        "type": "bullet",
        "inlines": [
          {
            "text": "모든 이용 데이터는 이용자의 기기에만 저장되므로, 기기 분실·초기화·앱 삭제 시 데이터가 사라질 수 있습니다. 이용자는 필요한 경우 백업 기능을 이용해 데이터를 직접 보관해야 합니다."
          }
        ]
      },
      {
        "type": "bullet",
        "inlines": [
          {
            "text": "알림은 운영체제의 알림 권한, 방해 금지 모드, 배터리 최적화, 기기 시간 설정 등에 따라 지연되거나 표시되지 않을 수 있습니다."
          }
        ]
      },
      {
        "type": "heading",
        "level": 2,
        "text": "제6조 (광고 게재)"
      },
      {
        "type": "bullet",
        "inlines": [
          {
            "text": "개발자는 서비스 운영을 위해 앱 화면 일부(소모품 목록 하단, 구독 목록 하단, 소모품·구독 추가 화면 하단, 설정 화면 상단)에 Google AdMob의 배너 광고를 게재합니다."
          }
        ]
      },
      {
        "type": "bullet",
        "inlines": [
          {
            "text": "광고 내용과 광고주가 제공하는 상품·서비스에 대한 책임은 해당 광고주에게 있습니다."
          }
        ]
      },
      {
        "type": "bullet",
        "inlines": [
          {
            "text": "광고는 맞춤형 광고가 포함될 수 있으며, 광고와 관련된 정보 처리는 개인정보처리방침에 따릅니다. 유럽경제지역(EEA)·영국·스위스 이용자에게는 Google UMP 광고 동의 화면이 표시되며, 동의 여부는 설정 > 광고 개인정보 옵션에서 변경할 수 있습니다."
          }
        ]
      },
      {
        "type": "heading",
        "level": 2,
        "text": "제7조 (제휴 마케팅 고지 — 쿠팡 파트너스)"
      },
      {
        "type": "bullet",
        "inlines": [
          {
            "text": "앱 안의 구매 버튼(최저가 보기·로켓배송 받기 등)을 누르면 쿠팡 등 외부 쇼핑몰의 앱 또는 웹 페이지로 이동합니다."
          }
        ]
      },
      {
        "type": "bullet",
        "inlines": [
          {
            "text": "이 서비스는 쿠팡 파트너스 활동의 일환으로, 이에 따른 일정액의 수수료를 제공받습니다.",
            "bold": true
          }
        ]
      },
      {
        "type": "bullet",
        "inlines": [
          {
            "text": "이용자가 제휴 링크를 통해 상품을 구매하더라도 이용자가 지불하는 가격에는 추가 비용이 발생하지 않습니다."
          }
        ]
      },
      {
        "type": "bullet",
        "inlines": [
          {
            "text": "앱에 표시되는 품목과 구매 링크는 편의를 위한 것이며, 특정 상품의 품질·가격·적합성을 보증하거나 추천하는 것이 아닙니다."
          }
        ]
      },
      {
        "type": "heading",
        "level": 2,
        "text": "제8조 (외부 쇼핑몰 이용에 대한 책임)"
      },
      {
        "type": "bullet",
        "inlines": [
          {
            "text": "외부 쇼핑몰에서 이루어지는 상품 검색, 주문, 결제, 배송, 교환·환불, 고객 응대 등 모든 거래는 이용자와 해당 쇼핑몰(또는 판매자) 사이에서 이루어지며, "
          },
          {
            "text": "그 책임은 해당 쇼핑몰과 판매자에게 있습니다.",
            "bold": true
          }
        ]
      },
      {
        "type": "bullet",
        "inlines": [
          {
            "text": "개발자는 거래의 당사자가 아니며, 외부 쇼핑몰의 상품 정보·가격·재고·배송에 대해 책임지지 않습니다."
          }
        ]
      },
      {
        "type": "bullet",
        "inlines": [
          {
            "text": "외부 쇼핑몰 이용 시에는 해당 쇼핑몰의 이용약관과 개인정보처리방침이 적용됩니다."
          }
        ]
      },
      {
        "type": "heading",
        "level": 2,
        "text": "제9조 (면책 조항)"
      },
      {
        "type": "bullet",
        "inlines": [
          {
            "text": "앱이 제공하는 추천 교체 주기, D-Day, 알림은 "
          },
          {
            "text": "일반적인 사용 환경을 기준으로 한 참고용 가이드",
            "bold": true
          },
          {
            "text": "입니다. 실제 교체 시기는 제품의 종류, 제조사 권장 사항, 사용 빈도와 환경에 따라 다를 수 있으므로, 이용자는 제품 설명서와 실제 상태를 함께 확인해야 합니다."
          }
        ]
      },
      {
        "type": "bullet",
        "inlines": [
          {
            "text": "개발자는 소모품의 실제 상태, 교체 지연 또는 미교체, 알림의 지연·누락, 이용자가 입력한 정보의 오류로 인해 발생한 위생·건강·차량·재산상의 문제에 대하여 법적 책임을 지지 않습니다."
          }
        ]
      },
      {
        "type": "bullet",
        "inlines": [
          {
            "text": "구독 관리 기능의 금액·다음 결제일·체험 종료일은 이용자가 입력한 참고 정보이며, 실제 결제 금액·갱신·해지는 Apple 또는 Google 등 해당 스토어의 구독 설정에서 확인해야 합니다. 개발자는 구독 결제를 처리하지 않으며, 입력 오류나 알림 지연으로 발생한 요금 문제에 책임을 지지 않습니다."
          }
        ]
      },
      {
        "type": "bullet",
        "inlines": [
          {
            "text": "특히 자동차 엔진오일·와이퍼 등 안전과 관련된 소모품은 반드시 차량 제조사 권장 주기와 정비 전문가의 점검을 따라야 합니다."
          }
        ]
      },
      {
        "type": "bullet",
        "inlines": [
          {
            "text": "개발자는 천재지변, 운영체제·기기 문제, 통신 장애, 제3자 서비스(Google, 쿠팡, GitHub 등)의 장애 등 개발자가 통제할 수 없는 사유로 서비스를 제공하지 못한 경우 책임을 지지 않습니다."
          }
        ]
      },
      {
        "type": "bullet",
        "inlines": [
          {
            "text": "앱은 무료로 제공되며, 이용자의 기기에만 저장되는 데이터의 손실에 대하여 개발자는 복구 의무를 지지 않습니다."
          }
        ]
      },
      {
        "type": "bullet",
        "inlines": [
          {
            "text": "다만, 위 내용에도 불구하고 개발자의 고의 또는 중대한 과실로 인한 손해에 대해서는 관련 법령에 따라 책임을 집니다."
          }
        ]
      },
      {
        "type": "heading",
        "level": 2,
        "text": "제10조 (서비스의 변경 및 중단)"
      },
      {
        "type": "paragraph",
        "inlines": [
          {
            "text": "개발자는 운영상·기술상 필요에 따라 서비스의 전부 또는 일부를 변경하거나 중단할 수 있으며, 이 경우 앱 업데이트 또는 스토어 안내를 통해 미리 알립니다."
          }
        ]
      },
      {
        "type": "heading",
        "level": 2,
        "text": "제11조 (지식재산권)"
      },
      {
        "type": "bullet",
        "inlines": [
          {
            "text": "앱의 디자인, 소스 코드, 아이콘, 문구 등에 대한 지식재산권은 개발자 또는 정당한 권리자에게 있습니다."
          }
        ]
      },
      {
        "type": "bullet",
        "inlines": [
          {
            "text": "이용자는 개발자의 사전 동의 없이 앱을 복제, 수정, 배포, 역설계하거나 상업적으로 이용할 수 없습니다."
          }
        ]
      },
      {
        "type": "bullet",
        "inlines": [
          {
            "text": "앱에 표시되는 제3자의 상표와 서비스 명칭은 각 권리자에게 귀속됩니다."
          }
        ]
      },
      {
        "type": "heading",
        "level": 2,
        "text": "제12조 (이용자의 의무)"
      },
      {
        "type": "paragraph",
        "inlines": [
          {
            "text": "이용자는 앱을 정상적인 용도로만 이용해야 하며, 앱 또는 광고·제휴 시스템을 부정한 방법(자동화된 클릭, 비정상적인 접근 등)으로 이용해서는 안 됩니다."
          }
        ]
      },
      {
        "type": "heading",
        "level": 2,
        "text": "제13조 (준거법 및 관할)"
      },
      {
        "type": "bullet",
        "inlines": [
          {
            "text": "이 약관은 대한민국 법률에 따라 해석됩니다."
          }
        ]
      },
      {
        "type": "bullet",
        "inlines": [
          {
            "text": "서비스 이용과 관련하여 분쟁이 발생한 경우 「민사소송법」에 따른 관할 법원을 관할 법원으로 합니다."
          }
        ]
      },
      {
        "type": "heading",
        "level": 2,
        "text": "제14조 (문의처)"
      },
      {
        "type": "bullet",
        "inlines": [
          {
            "text": "개발자: YKSoon"
          }
        ]
      },
      {
        "type": "bullet",
        "inlines": [
          {
            "text": "이메일: ksyong1990@gmail.com"
          }
        ]
      },
      {
        "type": "heading",
        "level": 2,
        "text": "부칙"
      },
      {
        "type": "bullet",
        "inlines": [
          {
            "text": "이 약관은 2026년 12월 16일부터 시행합니다."
          }
        ]
      }
    ]
  }
};
