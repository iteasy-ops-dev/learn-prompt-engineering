import { chromium } from '@playwright/test';

async function sleep(ms: number) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

async function learningSession2() {
  console.log('🎓 두 번째 모듈 학습을 시작합니다...\n');

  const browser = await chromium.launch({
    headless: false,
    slowMo: 300
  });

  const page = await browser.newPage({ viewport: { width: 1400, height: 900 } });

  try {
    // 1. 앱 접속
    console.log('📚 프롬프트 엔지니어링 학습 앱에 접속합니다...');
    await page.goto('http://localhost:5173');
    await sleep(2000);

    // 2. 현재 진행 상황 확인
    const progress = await page.locator('#total-progress').textContent();
    console.log(`📊 현재 진행률: ${progress}\n`);

    // 3. 학습 모듈로 이동
    console.log('📍 학습 모듈 목록으로 이동합니다...');
    await page.locator('.nav-tab[data-nav="modules"]').click();
    await sleep(1500);

    // 4. 두 번째 모듈 선택 (완료되지 않은 첫 번째 모듈)
    console.log('📍 다음 학습할 모듈을 찾습니다...');
    const unlockedModules = page.locator('.module-card:not(.locked):not(.completed)');
    const moduleCount = await unlockedModules.count();

    if (moduleCount === 0) {
      // 완료되지 않은 모듈이 없으면 두 번째 모듈 선택
      const secondModule = page.locator('.module-card').nth(1);
      const moduleTitle = await secondModule.locator('.module-card-title').textContent();
      console.log(`   📖 선택한 모듈: "${moduleTitle}"\n`);
      await secondModule.click();
    } else {
      const nextModule = unlockedModules.first();
      const moduleTitle = await nextModule.locator('.module-card-title').textContent();
      console.log(`   📖 선택한 모듈: "${moduleTitle}"\n`);
      await nextModule.click();
    }
    await sleep(2000);

    // 5. 모듈 제목 확인
    const detailTitle = await page.locator('#module-detail-title').textContent();
    console.log(`📖 "${detailTitle}" 모듈을 학습합니다.\n`);

    // 6. 설명 읽기
    console.log('📖 모듈 설명을 읽습니다...');
    const explanationContent = await page.locator('#explanation-content').textContent();
    console.log('─'.repeat(50));
    console.log(explanationContent?.slice(0, 300) + '...');
    console.log('─'.repeat(50) + '\n');
    await sleep(3000);

    // 7. 팁 확인
    console.log('💡 팁을 확인합니다...');
    const tips = await page.locator('#tips-list li').allTextContents();
    tips.forEach((tip, i) => console.log(`   팁 ${i + 1}: ${tip}`));
    console.log('');
    await sleep(2000);

    // 8. 흔한 실수 확인
    console.log('⚠️ 흔한 실수를 확인합니다...');
    const mistakes = await page.locator('#mistakes-list li').allTextContents();
    mistakes.forEach((mistake, i) => console.log(`   실수 ${i + 1}: ${mistake}`));
    console.log('');
    await sleep(2000);

    // 9. 예시 탭으로 이동
    console.log('📍 예시 탭으로 이동합니다...');
    await page.locator('.tab-button[data-tab="examples"]').click();
    await sleep(2000);

    // 10. 예시 확인
    console.log('📝 좋은 예시와 나쁜 예시를 비교합니다...');
    const exampleCards = page.locator('.example-card');
    const exampleCount = await exampleCards.count();

    for (let i = 0; i < Math.min(exampleCount, 2); i++) {
      const card = exampleCards.nth(i);
      const header = await card.locator('.example-header').textContent();
      console.log(`\n   📌 ${header}`);

      const badPrompt = await card.locator('.example-prompt.bad').textContent();
      const goodPrompt = await card.locator('.example-prompt.good').textContent();

      if (badPrompt) console.log(`   ❌ 나쁜 예: ${badPrompt.slice(0, 80)}...`);
      if (goodPrompt) console.log(`   ✅ 좋은 예: ${goodPrompt.slice(0, 80)}...`);
    }
    console.log('');
    await sleep(2000);

    // 11. 실습 탭으로 이동
    console.log('📍 실습 탭으로 이동합니다...');
    await page.locator('.tab-button[data-tab="practice"]').click();
    await sleep(2000);

    // 12. 연습 과제 확인
    const instruction = await page.locator('#practice-instruction').textContent();
    console.log('📋 연습 과제:');
    console.log('─'.repeat(50));
    console.log(instruction?.slice(0, 300) + '...');
    console.log('─'.repeat(50) + '\n');

    // 13. 힌트 확인
    console.log('💡 힌트를 먼저 확인합니다...');
    await page.locator('#hint-toggle').click();
    await sleep(1000);

    // 힌트 클릭해서 내용 보기
    const hintItems = page.locator('.hint-item.locked');
    const hintCount = await hintItems.count();
    for (let i = 0; i < Math.min(hintCount, 2); i++) {
      await hintItems.nth(0).click();
      await sleep(500);
    }

    const visibleHints = await page.locator('.hint-item:not(.locked)').allTextContents();
    visibleHints.forEach((hint, i) => console.log(`   힌트 ${i + 1}: ${hint.slice(0, 60)}...`));
    console.log('');
    await sleep(1500);

    // 14. 프롬프트 작성 (모듈 내용에 맞게)
    console.log('✍️ 학습 내용을 바탕으로 프롬프트를 작성합니다...');

    // 모듈에 맞는 프롬프트 작성
    let prompt = '';
    if (detailTitle?.includes('명확')) {
      prompt = `저는 Python을 배우고 있는 초보 개발자입니다.

다음 요청사항에 맞게 도와주세요:

**목표**: 간단한 할 일 목록(To-Do List) 프로그램 만들기

**구체적인 요구사항**:
1. 할 일 추가 기능
2. 할 일 목록 보기 기능
3. 할 일 삭제 기능
4. 리스트로 데이터 저장

**출력 형식**:
- 각 기능별로 코드 설명 포함
- 전체 코드는 마지막에 정리
- 초보자도 이해할 수 있는 주석 추가

단계별로 설명해주세요.`;
    } else if (detailTitle?.includes('역할')) {
      prompt = `당신은 10년 경력의 시니어 요리사입니다.
요리 초보자인 저에게 맛있는 김치찌개 만드는 법을 알려주세요.

**요청사항**:
- 재료 목록과 양 (2인분 기준)
- 단계별 조리 과정
- 초보자가 실수하기 쉬운 부분 주의사항
- 맛을 더 좋게 하는 비법 팁

친절하고 이해하기 쉽게 설명해주세요.`;
    } else {
      prompt = `제주도 3일 여행 일정을 추천해주세요.

**여행 정보**:
- 여행 인원: 2명 (커플)
- 여행 시기: 봄 (4월)
- 관심사: 자연 경관, 맛집, 카페
- 이동 수단: 렌터카

**요청사항**:
1. 일자별 상세 일정
2. 추천 맛집과 카페
3. 예상 소요 시간
4. 꿀팁

표 형식으로 정리해주세요.`;
    }

    await page.locator('#prompt-input').fill(prompt);
    console.log('   프롬프트 입력 완료!\n');
    console.log('─'.repeat(50));
    console.log(prompt);
    console.log('─'.repeat(50) + '\n');
    await sleep(2000);

    // 15. 프롬프트 전송
    console.log('🚀 프롬프트를 Ollama에 전송합니다...');
    await page.locator('#submit-prompt').click();

    // 16. 응답 대기
    console.log('⏳ AI 응답을 기다립니다...');

    let responseReceived = false;
    for (let i = 0; i < 90; i++) {
      await sleep(1000);
      const responseText = await page.locator('#response-text').textContent();
      const hasPlaceholder = await page.locator('.response-placeholder').count();

      if (hasPlaceholder === 0 && responseText && responseText.length > 100) {
        responseReceived = true;
        console.log('\n📬 AI 응답을 받았습니다!');
        console.log('─'.repeat(50));
        console.log(responseText?.slice(0, 800) + '...');
        console.log('─'.repeat(50) + '\n');
        break;
      }

      if (i % 5 === 0) {
        process.stdout.write('.');
      }
    }

    if (!responseReceived) {
      console.log('\n⚠️ 응답 대기 시간 초과\n');
    }

    await sleep(3000);

    // 17. 자기 평가
    const evaluationForm = page.locator('#evaluation-form');
    const isEvalVisible = await evaluationForm.isVisible();

    if (isEvalVisible) {
      console.log('📝 자기 평가를 진행합니다...');

      // 점수 선택 (5점 - 잘 작성했으니까!)
      await page.locator('.rating-btn[data-score="5"]').click();
      console.log('   ⭐ 점수: 5/5 선택 (학습 내용을 잘 적용했습니다!)');
      await sleep(1000);

      // 체크리스트 모두 선택
      const checklistItems = page.locator('.checklist-item');
      const checkCount = await checklistItems.count();
      for (let i = 0; i < checkCount; i++) {
        await checklistItems.nth(i).click();
        await sleep(400);
      }
      console.log(`   ✅ 체크리스트 ${checkCount}개 항목 모두 선택`);
      await sleep(1500);

      // 완료 버튼 클릭
      console.log('   완료 버튼 클릭...');
      await page.locator('#complete-exercise').click();
      await sleep(2000);
      console.log('   🎉 모듈 학습 완료!\n');
    }

    // 18. 대시보드에서 진행률 확인
    await page.locator('.nav-tab[data-nav="dashboard"]').click();
    await sleep(1500);
    const newProgress = await page.locator('#total-progress').textContent();
    const completedModules = await page.locator('#stat-completed').textContent();

    console.log('📊 학습 현황:');
    console.log(`   진행률: ${newProgress}`);
    console.log(`   완료한 모듈: ${completedModules}개\n`);

    console.log('🎉 두 번째 모듈 학습이 완료되었습니다!');
    console.log('   20초 동안 브라우저를 열어둡니다...\n');
    await sleep(20000);

  } catch (error) {
    console.error('❌ 오류 발생:', error);
    await sleep(10000);
  } finally {
    await browser.close();
    console.log('👋 브라우저를 종료했습니다.');
  }
}

learningSession2();
