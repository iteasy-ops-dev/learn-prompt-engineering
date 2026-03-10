import { chromium } from '@playwright/test';

async function sleep(ms: number) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

async function learningSession() {
  console.log('🎓 학습 세션을 시작합니다...\n');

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

    // 4. 첫 번째 모듈 선택
    console.log('📍 첫 번째 모듈을 선택합니다...');
    const firstModule = page.locator('.module-card:not(.locked)').first();
    const moduleTitle = await firstModule.locator('.module-card-title').textContent();
    console.log(`   📖 선택한 모듈: "${moduleTitle}"\n`);
    await firstModule.click();
    await sleep(2000);

    // 5. 설명 읽기
    console.log('📖 모듈 설명을 읽습니다...');
    const explanationContent = await page.locator('#explanation-content').textContent();
    console.log(`   내용 미리보기: "${explanationContent?.slice(0, 100)}..."\n`);
    await sleep(2000);

    // 6. 팁 확인
    console.log('💡 팁을 확인합니다...');
    const tips = await page.locator('#tips-list li').allTextContents();
    tips.forEach((tip, i) => console.log(`   팁 ${i + 1}: ${tip}`));
    console.log('');
    await sleep(1500);

    // 7. 예시 탭으로 이동
    console.log('📍 예시 탭으로 이동합니다...');
    await page.locator('.tab-button[data-tab="examples"]').click();
    await sleep(2000);

    // 8. 예시 확인
    console.log('📝 예시를 확인합니다...');
    const exampleCards = await page.locator('.example-card').count();
    console.log(`   ${exampleCards}개의 예시가 있습니다.\n`);
    await sleep(1500);

    // 9. 실습 탭으로 이동
    console.log('📍 실습 탭으로 이동합니다...');
    await page.locator('.tab-button[data-tab="practice"]').click();
    await sleep(2000);

    // 10. 연습 과제 확인
    const instruction = await page.locator('#practice-instruction').textContent();
    console.log('📋 연습 과제:');
    console.log(`   "${instruction?.slice(0, 150)}..."\n`);

    // 11. 힌트 확인
    console.log('💡 힌트를 확인합니다...');
    await page.locator('#hint-toggle').click();
    await sleep(1000);
    const hints = await page.locator('.hint-item').allTextContents();
    hints.slice(0, 3).forEach((hint, i) => console.log(`   힌트 ${i + 1}: ${hint.slice(0, 50)}...`));
    console.log('');
    await sleep(1500);

    // 12. 프롬프트 작성
    console.log('✍️ 프롬프트를 작성합니다...');
    const prompt = `당신은 프롬프트 엔지니어링 전문가입니다.

다음 조건에 맞는 효과적인 프롬프트 작성 방법을 알려주세요:
1. 명확한 역할 설정
2. 구체적인 요청사항
3. 원하는 출력 형식 지정

단계별로 설명해주세요.`;

    await page.locator('#prompt-input').fill(prompt);
    console.log('   프롬프트 입력 완료!\n');
    await sleep(1500);

    // 13. 프롬프트 전송
    console.log('🚀 프롬프트를 Ollama에 전송합니다...');
    await page.locator('#submit-prompt').click();

    // 14. 응답 대기
    console.log('⏳ AI 응답을 기다립니다...');

    // 응답이 올 때까지 대기 (최대 60초)
    let responseReceived = false;
    for (let i = 0; i < 60; i++) {
      await sleep(1000);
      const responseText = await page.locator('#response-text').textContent();
      const hasPlaceholder = await page.locator('.response-placeholder').count();

      if (hasPlaceholder === 0 && responseText && responseText.length > 50) {
        responseReceived = true;
        console.log('\n📬 AI 응답을 받았습니다!');
        console.log('─'.repeat(50));
        console.log(responseText?.slice(0, 500) + '...');
        console.log('─'.repeat(50) + '\n');
        break;
      }

      if (i % 5 === 0) {
        process.stdout.write('.');
      }
    }

    if (!responseReceived) {
      console.log('\n⚠️ 응답 대기 시간 초과 (Ollama 서버 확인 필요)\n');
    }

    await sleep(2000);

    // 15. 자기 평가
    const evaluationForm = page.locator('#evaluation-form');
    const isEvalVisible = await evaluationForm.isVisible();

    if (isEvalVisible) {
      console.log('📝 자기 평가를 진행합니다...');

      // 점수 선택 (4점)
      await page.locator('.rating-btn[data-score="4"]').click();
      console.log('   점수: 4/5 선택');
      await sleep(1000);

      // 체크리스트 선택
      const checklistItems = page.locator('.checklist-item');
      const checkCount = await checklistItems.count();
      for (let i = 0; i < Math.min(checkCount, 3); i++) {
        await checklistItems.nth(i).click();
        await sleep(500);
      }
      console.log('   체크리스트 항목 선택 완료');
      await sleep(1500);

      // 완료 버튼 클릭
      console.log('   완료 버튼 클릭...');
      await page.locator('#complete-exercise').click();
      await sleep(2000);
      console.log('   ✅ 모듈 학습 완료!\n');
    }

    // 16. 진행률 확인
    await page.locator('.nav-tab[data-nav="dashboard"]').click();
    await sleep(1500);
    const newProgress = await page.locator('#total-progress').textContent();
    console.log(`📊 업데이트된 진행률: ${newProgress}`);

    console.log('\n🎉 학습 세션이 완료되었습니다!');
    console.log('   30초 동안 브라우저를 열어둡니다. 직접 확인해보세요...\n');
    await sleep(30000);

  } catch (error) {
    console.error('❌ 오류 발생:', error);
    await sleep(10000);
  } finally {
    await browser.close();
    console.log('👋 브라우저를 종료했습니다.');
  }
}

learningSession();
