(() => {
  'use strict';
  const profiles = [
    {
      name: "한예린",
      featured: true,
      job: "브랜드 프로모터",
      area: "부산·경남",
      tags: ["북페스티벌","스탬프 투어","기념품 교환"],
      desc: "축제 지도를 함께 펴고 남은 시간에 들를 수 있는 코스를 짚어드려요. 마지막 도장을 받은 분께는 기념품 교환까지 안내합니다.",
      asset: "portrait13",
      base: "부산 전역 · 김해 · 양산",
      travel: "창원·울산 당일 이동, 그 외 지역은 운영 시간에 따라 협의",
      expenses: "부산 시내 교통비 포함. 시외 이동비와 숙박비는 별도 협의.",
      fee: 350000,
      hours: 7,
      overtime: 30000,
      included: "투어 코스 숙지, 참여 카드 안내, 기념품 지급 수량 기록",
      prep: "최신 행사 지도와 교환 조건, 품절 시 대체 안내 문구를 보내 주세요.",
      look: "한국어 응대 · 축제 운영팀 정장 또는 지정 재킷",
      work: [["가족 북페스티벌","어린이 동반 방문객에게 지도에서 가까운 체험 부스를 짚어드렸어요."],["독서 문화 스탬프 투어","완주 카드를 확인하고 시간대별 기념품 지급 수량을 운영팀에 전달했어요."]],
      shots: [["축제 지도 안내","가족 방문객에게 지도를 펼쳐 투어 코스를 보여주는 모습"],["완주 기념품 교환","스탬프 카드를 확인하고 기념품을 건네는 모습"]]
    },
    {
      name: "이서진",
      featured: true,
      job: "브랜드 프로모터",
      area: "서울·인천",
      tags: ["컨퍼런스 등록","명찰 배부","세션 안내"],
      desc: "등록대에서 예약 명단을 확인하고 명찰과 첫 세션 위치를 함께 안내해요. 현장 등록 손님은 별도 창구로 연결합니다.",
      asset: "portrait12",
      base: "서울 전역 · 인천 · 광명",
      travel: "경기 서부 당일 이동, 이른 집결이나 타 권역 일정은 협의",
      expenses: "서울·인천 대중교통비 포함. 조조 이동과 숙박은 사전 협의.",
      fee: 350000,
      hours: 7,
      overtime: 30000,
      included: "등록 명단 대조, 명찰 배부, 세션별 입장 동선 안내",
      prep: "명찰 구분 기준과 등록 예외 처리 절차, 세션별 장소를 공유해 주세요.",
      look: "한국어 응대 · 비즈니스 정장 또는 행사 지정 재킷",
      work: [["파트너 컨퍼런스","동명이인은 소속을 확인한 뒤 명찰을 전달하고 강연장 위치를 안내했어요."],["세미나 입장 운영","입장 시간이 겹치는 두 세션의 대기 줄을 구분하고 현장 등록자를 접수대로 연결했어요."]],
      shots: [["명찰 배부","컨퍼런스 등록대에서 방문객에게 명찰을 전달하는 모습"],["강연장 안내","참석자에게 강연장 입구를 안내하는 모습"]]
    },
    {
      name: "정유나",
      featured: true,
      job: "브랜드 프로모터",
      area: "서울·경기",
      tags: ["문구 팝업","꾸미기 체험","체험 테이블 운영"],
      desc: "어떤 도안부터 고를지 망설이는 손님에게 견본을 보여드려요. 첫 도장은 함께 찍고, 그다음은 직접 꾸며볼 수 있게 돕습니다.",
      asset: "portrait10",
      base: "서울 전역 · 고양 · 부천",
      travel: "인천·수원 당일 이동, 그 외 지역은 일정 협의",
      expenses: "서울 시내 교통비 포함. 시외 교통비와 숙박비는 사전 협의.",
      fee: 350000,
      hours: 7,
      overtime: 30000,
      included: "체험 견본 준비, 도구 사용 시연, 회차별 재료 수량 확인",
      prep: "도안 종류와 체험 시간, 한 사람이 사용할 수 있는 재료 수량을 알려 주세요.",
      look: "한국어 응대 · 행사 지정 정장 또는 테일러드 재킷",
      work: [["문구 브랜드 팝업","카드에 도장을 찍는 순서를 보여드리고 테이블마다 잉크와 시험지를 채워 두었어요."],["종이 소품 체험전","완성 견본을 색상별로 진열해 방문객이 원하는 조합을 고를 수 있게 했어요."]],
      shots: [["도장 체험 시연","문구 팝업에서 방문객에게 도장 체험을 안내하는 모습"],["색상 견본 안내","종이 견본을 보여주며 색상을 안내하는 모습"]]
    },
    {
      name: "김서윤",
      job: "행사 MC",
      area: "서울·경기",
      tags: ["기업 행사","신제품 론칭","전시·박람회"],
      desc: "신제품의 첫 공개부터 기업 행사까지, 브랜드의 이야기를 관객에게 전하는 진행.",
      asset: "portrait1",
      studioSrc: "assets/images/people/portrait1-studio.webp",
      base: "서울 전역 · 고양 · 성남 · 수원",
      travel: "인천·충청권 당일 출장, 그 외 지역은 숙박 일정 협의",
      expenses: "기본 지역 교통비 포함. 그 외 지역은 왕복 교통비 별도.",
      fee: 350000,
      hours: 7,
      overtime: 30000,
      included: "사전 미팅 1회, 진행 대본 검토, 당일 리허설 30분",
      prep: "행사 순서표와 발표자 이름·직함을 사전에 공유해 주세요.",
      look: "한국어 진행 · 정장 또는 브랜드 컬러 재킷",
      work: [["신제품 공개 행사","발표자 4명의 등단 큐를 맞추고 제품 공개와 질의응답을 연결했어요."],["기업 파트너 초청 행사","내빈 소개와 시상, 단체 촬영까지 순서에 맞춰 진행했어요."]],
      shots: [["신제품 공개 무대","마이크를 들고 신제품 공개 행사를 진행하는 모습"],["무대 리허설","무대 스태프와 큐시트를 확인하는 모습"]]
    },
    {
      name: "윤하윤",
      job: "브랜드 프로모터",
      area: "서울·경기",
      tags: ["팝업스토어","제품 체험","고객 응대"],
      desc: "제품 체험과 방문객 응대를 맡아 현장에서 자연스러운 참여를 이끄는 운영.",
      asset: "portrait2",
      studioSrc: "assets/images/people/portrait2-studio.webp",
      base: "서울 전역 · 성남 · 하남 · 고양",
      travel: "인천·경기 전역 당일 이동, 충청권은 연속 일정 협의",
      expenses: "서울 시내 교통비 포함. 시외 이동과 숙박은 사전 협의.",
      fee: 350000,
      hours: 7,
      overtime: 30000,
      included: "제품 브리핑 30분, 방문객 안내, 체험 인원 집계",
      prep: "체험 제품, 안내 문구, 대기 동선을 미리 알려 주세요.",
      look: "한국어 응대 · 브랜드 지정 정장 또는 재킷",
      work: [["라이프스타일 팝업","입장 대기를 정리하고 방문객을 체험 테이블로 안내했어요."],["신제품 체험 부스","제품 사용 순서를 시연하고 방문객의 질문을 담당자에게 전달했어요."]],
      shots: [["팝업 방문객 안내","팝업 체험대 앞에서 방문객을 맞이하는 모습"],["제품 체험 안내","방문객에게 제품 사용법을 설명하는 모습"]]
    },
    {
      name: "박지원",
      job: "행사 MC",
      area: "부산·경남",
      tags: ["컨퍼런스","시상식","전시 안내"],
      desc: "컨퍼런스와 시상식의 순서를 조율하고 현장 안내까지 이어가는 진행.",
      asset: "portrait3",
      studioSrc: "assets/images/people/portrait3-studio.webp",
      base: "부산 전역 · 창원 · 김해 · 양산",
      travel: "울산·경남 당일 출장, 수도권은 전날 이동 협의",
      expenses: "부산 교통비 포함. 장거리 철도·숙박비 별도.",
      fee: 350000,
      hours: 7,
      overtime: 30000,
      included: "발표자 사전 브리핑, 큐시트 점검, 리허설 40분",
      prep: "발표 자료와 수상자 명단, 이름 발음을 확인할 수 있게 공유해 주세요.",
      look: "한국어 진행 · 영어 발표자 소개 가능 · 포멀 정장",
      work: [["산업 컨퍼런스","세션 시간을 관리하며 연사 소개와 발표 전환을 맡았어요."],["정기 시상식","수상자 호명과 시상자 등단, 포토타임 동선을 조율했어요."]],
      shots: [["컨퍼런스 진행","컨퍼런스 무대에서 발표 순서를 안내하는 모습"],["시상식 무대","무대에서 수상자를 맞이하는 모습"]]
    },
    {
      name: "강민재",
      job: "행사 MC",
      area: "서울·인천",
      tags: ["토크 콘서트","패널 토론","관객 Q&A"],
      desc: "패널의 답변에서 다음 질문을 끌어내고, 객석에서 받은 질문을 대화에 연결합니다.",
      asset: "portrait4",
      studioSrc: "assets/images/people/portrait4-studio.webp",
      base: "서울 전역 · 인천 · 부천",
      travel: "경기 서부 당일 출장, 전국 토크 행사는 일정 협의",
      expenses: "기본 지역 교통비 포함. 원거리 이동비는 견적에 별도 표시.",
      fee: 350000,
      hours: 7,
      overtime: 30000,
      included: "패널 사전 통화, 질문지 구성, 음향 리허설 30분",
      prep: "패널 소개와 토론 주제, 객석 질문 접수 방식을 알려 주세요.",
      look: "한국어 진행 · 비즈니스 캐주얼 또는 정장",
      work: [["창업자 패널 토크","세 패널에게 균형 있게 질문을 배분하고 대화를 정리했어요."],["사내 타운홀","객석 마이크를 받아 질문을 정리하고 답변자에게 연결했어요."]],
      shots: [["패널 토크","패널들과 함께 앉아 토크를 진행하는 모습"],["객석 질의응답","객석에서 질문을 듣고 대화를 이어가는 모습"]]
    },
    {
      name: "최수빈",
      job: "브랜드 프로모터",
      area: "대전·세종",
      tags: ["시음·시식","샘플링","신제품 안내"],
      desc: "시식대에서 제품별 맛의 차이를 소개하고, 방문객이 고른 샘플과 현장 반응을 기록합니다.",
      asset: "portrait5",
      base: "대전 전역 · 세종 · 공주",
      travel: "청주·천안·아산 당일 이동, 타 권역은 연속 행사 협의",
      expenses: "대전·세종 교통비 포함. 타 지역은 이동 거리 기준 협의.",
      fee: 350000,
      hours: 7,
      overtime: 30000,
      included: "제품 교육 30분, 시음 운영, 샘플 수량 기록",
      prep: "원재료·알레르기 안내와 보관 온도, 배포 수량을 공유해 주세요.",
      look: "한국어 응대 · 행사 지정 정장, 시음 위생 기준 사전 확인",
      work: [["지역 식음료 시음회","세 가지 맛을 소개하고 방문객이 선택한 샘플 수량을 기록했어요."],["신제품 샘플링","샘플 보관 상태를 점검하고 현장 반응을 담당자와 공유했어요."]],
      shots: [["음료 시음 운영","시음대에서 방문객에게 샘플 컵을 건네는 모습"],["제품 소개","제품을 보여주며 특징을 설명하는 모습"]]
    },
    {
      name: "임도윤",
      job: "브랜드 프로모터",
      area: "서울·경기",
      tags: ["디지털 체험","기기 시연","전시 부스"],
      desc: "처음 접하는 기기도 직접 써볼 수 있도록 시연하고, 체험 중 자주 나오는 질문을 정리합니다.",
      asset: "portrait6",
      base: "서울 전역 · 성남 · 수원 · 용인",
      travel: "수도권 당일 이동, 전국 전시장은 설치 일정과 함께 협의",
      expenses: "기본 지역 교통비 포함. 장거리 교통·숙박비 별도.",
      fee: 350000,
      hours: 7,
      overtime: 30000,
      included: "시연 시나리오 숙지, 기기 점검, 반복 문의 정리",
      prep: "시연 기기와 테스트 계정, 현장 네트워크 조건을 알려 주세요.",
      look: "한국어 응대 · 영어 기본 제품 안내 · 전시 운영팀 정장",
      work: [["모바일 기기 체험전","태블릿을 처음 접하는 방문객에게 핵심 기능을 단계별로 시연했어요."],["기업 기술 전시","개장 전 화면을 점검하고 시연 중 접수된 질문을 모았어요."]],
      shots: [["태블릿 시연","전시장에서 방문객에게 태블릿을 시연하는 모습"],["부스 준비","모니터가 있는 시연 부스를 준비하는 모습"]]
    },
    {
      name: "오시은",
      job: "행사 MC",
      area: "광주·전남",
      tags: ["지역 축제","문화 공연","개막식"],
      desc: "출연팀의 이야기로 무대를 열고, 다음 공연이나 관객 참여 순서로 자연스럽게 넘어갑니다.",
      asset: "portrait7",
      base: "광주 전역 · 나주 · 담양 · 화순",
      travel: "전남·전북 당일 출장, 도서 지역은 배편·숙박 협의",
      expenses: "광주 교통비 포함. 시외 이동·선박·숙박비는 사전 협의.",
      fee: 350000,
      hours: 7,
      overtime: 30000,
      included: "공연팀 소개문 검토, 개막 순서 조율, 리허설 40분",
      prep: "공연 순서와 우천 대응 계획, 출연팀 소개 자료가 필요해요.",
      look: "한국어 진행 · 야외 행사 정장 또는 세미 정장",
      work: [["지역 문화축제","개막 인사부터 공연팀 교체 시간의 관객 소통까지 맡았어요."],["야외 음악회","백스테이지에서 출연팀과 큐를 맞추고 다음 공연을 소개했어요."]],
      shots: [["축제 개막 진행","야외 축제 무대에서 관객을 향해 진행하는 모습"],["공연 전 큐 확인","백스테이지에서 진행 순서를 확인하는 모습"]]
    },
    {
      name: "권현우",
      job: "행사 MC",
      area: "대구·경북",
      tags: ["스포츠 행사","팀 레크리에이션","사내 체육대회"],
      desc: "경기 규칙을 짧게 설명하고 팀별 응원과 현장 중계를 맡아, 대기 중인 관객도 경기에 참여하게 합니다.",
      asset: "portrait8",
      base: "대구 전역 · 경산 · 구미 · 영천",
      travel: "경북·울산 당일 출장, 전국 체육 행사는 일정 협의",
      expenses: "대구·경산 교통비 포함. 타 지역 이동비 및 숙박비 별도.",
      fee: 350000,
      hours: 7,
      overtime: 30000,
      included: "팀 구성 상담, 경기 순서 조율, 음향 체크 30분",
      prep: "참여 인원과 연령대, 운동장 크기, 준비된 경기 도구를 알려 주세요.",
      look: "한국어 진행 · 야외 활동복 또는 팀 컬러 폴로셔츠",
      work: [["사내 체육대회","경기 규칙을 설명하고 팀 응원과 현장 중계를 진행했어요."],["팀워크 운동회","릴레이 코스를 시범으로 보여주고 팀별 출발 순서를 조율했어요."]],
      shots: [["체육대회 진행","운동장에서 마이크로 참가팀을 안내하는 모습"],["릴레이 시범","경기 참가자에게 활동 방식을 보여주는 모습"]]
    },
    {
      name: "서다온",
      job: "브랜드 프로모터",
      area: "부산·울산",
      tags: ["가족 행사","체험 접수","방문객 안내"],
      desc: "가족 단위 방문객에게 체험별 소요 시간과 대기 순서를 안내하고, 연령에 맞는 프로그램 접수를 돕습니다.",
      asset: "portrait9",
      base: "부산 전역 · 울산 · 양산",
      travel: "김해·창원 당일 이동, 경북권은 행사 시간에 따라 협의",
      expenses: "부산 시내 교통비 포함. 이른 집결·장거리 이동은 실비 협의.",
      fee: 350000,
      hours: 7,
      overtime: 30000,
      included: "운영 브리핑, 체험 접수, 회차별 인원·대기열 확인",
      prep: "연령별 참여 기준과 회차 정원, 현장 문의 담당자를 공유해 주세요.",
      look: "한국어 응대 · 활동하기 편한 팬츠 정장 또는 지정 재킷",
      work: [["가족 체험 행사","체험 회차를 배정하고 보호자에게 대기 순서와 장소를 안내했어요."],["주말 참여형 팝업","체험 도구 사용법을 보여주고 방문객의 다음 이동을 도왔어요."]],
      shots: [["체험 접수","가족 행사 접수대에서 방문객을 맞이하는 모습"],["체험 동선 안내","체험 공간에서 방문객에게 활동 방법을 보여주는 모습"]]
    },
    {
      name: "신채원",
      job: "브랜드 프로모터",
      area: "대전·충청",
      tags: ["오디오 기기","청음 체험","전시 부스"],
      desc: "같은 곡을 두 기기로 들어보며 착용감과 소리의 차이를 비교할 수 있도록 청음 부스를 운영합니다.",
      asset: "portrait11",
      base: "대전 전역 · 세종 · 청주",
      travel: "천안·아산 당일 이동, 수도권 전시는 연속 일정 협의",
      expenses: "대전 시내 교통비 포함. 타 지역은 왕복 교통비와 숙박 여부 사전 협의.",
      fee: 350000,
      hours: 7,
      overtime: 30000,
      included: "시연 기기 연결 확인, 청음 안내, 모델별 현장 질문 정리",
      prep: "기기별 사용 설명서와 시연 음원, 제품 문의를 받을 담당자를 알려 주세요.",
      look: "한국어 응대 · 전시 지정 정장 또는 테일러드 재킷",
      work: [["휴대용 오디오 체험전","방문객이 직접 재생과 볼륨 조절을 해볼 수 있게 기기 조작을 안내했어요."],["헤드폰 비교 청음회","두 모델을 번갈아 들려드리고 착용감과 기능에 관한 질문을 모아 전달했어요."]],
      shots: [["오디오 기기 시연","전시 부스에서 방문객에게 오디오 기기를 설명하는 모습"],["청음 상담","헤드폰 체험대에서 방문객의 질문을 듣는 모습"]]
    }
  ];

  const won = new Intl.NumberFormat('ko-KR');
  function studioSrc(person) {
    return person.studioSrc || window.epAssets[person.asset];
  }

  function photosFor(person) {
    const field = person.shots.map(([title, scene], index) => ({
      src: 'assets/images/people/' + person.asset + '-field-' + (index + 1) + '.webp',
      title, alt: person.name + ' · ' + scene + ' (AI 예시)'
    }));
    return [...field, { studio:true, src: studioSrc(person), title: '스튜디오 프로필', alt: person.name + '의 스튜디오 프로필 (AI 예시)' }];
  }

  function term(label, value) {
    return `<div><dt>${label}</dt><dd>${value}</dd></div>`;
  }

  function profileHTML(index) {
    const p = profiles[index];
    const photos = photosFor(p);
    const thumbs = photos.map((photo, i) => `<button type="button" class="pf-thumb" data-pf-photo="${i}"
      aria-label="${photo.title} 사진 보기" aria-pressed="${i === 0}" aria-controls="pf-featured">
      <img src="${photo.src}" alt=""><span>${photo.title}</span></button>`).join('');
    const work = p.work.map(([title, detail]) => `<li><strong>${title}</strong><p>${detail}</p></li>`).join('');
    return `<div class="pf-scroll" data-pf-person="${index}">
      <header class="pf-head">
        <p class="pf-sample">가상 프로필 · AI 예시 사진</p>
        <div class="pf-name"><h2 id="sp-dlg-title">${p.name}</h2><span>${p.job}</span></div>
        <p class="pf-intro">${p.desc}</p>
      </header>
      <dl class="pf-facts">
        ${term('기본 활동 지역', p.area)}
        ${term('예시 출연료', won.format(p.fee) + '원 <small>/ ' + p.hours + '시간</small>')}
      </dl>
      <div class="pf-grid">
        <section class="pf-gallery" aria-labelledby="pf-photos-title">
          <div class="pf-gallery-head"><h3 id="pf-photos-title">포트폴리오</h3>
            <div class="pf-photo-nav" role="group" aria-label="사진 순서">
              <button type="button" data-pf-step="-1" aria-label="이전 사진" aria-controls="pf-featured">‹</button>
              <span data-pf-counter>1 / ${photos.length}</span>
              <button type="button" data-pf-step="1" aria-label="다음 사진" aria-controls="pf-featured">›</button>
            </div>
          </div>
          <figure id="pf-featured"><img src="${photos[0].src}" alt="${photos[0].alt}"><figcaption aria-live="polite">${photos[0].title}</figcaption></figure>
          <div class="pf-choices" role="group" aria-label="포트폴리오 사진 선택">${thumbs}</div>
        </section>
        <div class="pf-terms">
          <section><h3>활동 지역과 출장</h3><dl>
            ${term('기본 활동권', p.base)}${term('출장 가능권', p.travel)}${term('교통·숙박', p.expenses)}
          </dl></section>
          <section><h3>출연 조건</h3><dl>
            ${term('기본 구성', p.included)}${term('시간 연장', '1시간당 ' + won.format(p.overtime) + '원 · 사전 협의')}
            ${term('언어·복장', p.look)}${term('사전 준비', p.prep)}
          </dl></section>
        </div>
      </div>
      <section class="pf-work"><h3>대표 행사 경험</h3><p class="pf-specialties">${p.tags.join(' · ')}</p><ul role="list">${work}</ul></section>
    </div>
    <footer class="pf-foot"><small>이력과 출연료는 예시이며 금액은 부가세를 포함합니다. 가능 일정과 최종 견적은 문의 시 확인해 주세요.</small>
      <a class="sp-pill" data-sp-request="프로모터·행사 MC|${p.name} 섭외 문의" href="#agency">${p.name} 섭외 문의 <span aria-hidden="true">↗</span></a></footer>`;
  }

  function selectPhoto(button) {
    const root = button.closest('[data-pf-person]');
    const photos = photosFor(profiles[root.dataset.pfPerson]);
    const thumbs = Array.from(root.querySelectorAll('[data-pf-photo]'));
    const current = thumbs.findIndex(thumb => thumb.getAttribute('aria-pressed') === 'true');
    const index = button.hasAttribute('data-pf-step')
      ? (current + Number(button.dataset.pfStep) + photos.length) % photos.length
      : Number(button.dataset.pfPhoto);
    const photo = photos[index];
    const figure = root.querySelector('#pf-featured');
    const image = figure.querySelector('img');
    figure.classList.toggle('pf-studio', !!photo.studio);
    image.src = photo.src;
    image.alt = photo.alt;
    figure.querySelector('figcaption').textContent = photo.title;
    root.querySelector('[data-pf-counter]').textContent = (index + 1) + ' / ' + photos.length;
    thumbs.forEach((thumb, i) => thumb.setAttribute('aria-pressed', String(i === index)));
  }

  window.turnoutProfiles = { people: profiles, studioSrc, profileHTML, selectPhoto };
})();
