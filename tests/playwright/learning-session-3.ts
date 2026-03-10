import { chromium } from '@playwright/test';

async function sleep(ms: number) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

async function learningSession3() {
  console.log('🎓 연속 학습 세션을 시작합니다!\n');
  console.log('   모듈 1, 2, 3을 순서대로 학습합니다.\n');

  const browser = await chromium.launch({
    headless: false,
    slowMo: 200
  });

  const context = await browser.newContext({
    viewport: { width: 1400, height: 900 }
  });
  const page = await context.newPage();

  try {
    await page.goto('http://localhost:5173');
    await sleep(2000);

    // 총 3개 모듈 학습
    for (let moduleIndex = 0; moduleIndex < 3; moduleIndex++) {
      console.log('═'.repeat(60));
      console.log(`📚 모듈 ${moduleIndex + 1}/3 학습 시작`);
      console.log('═'.repeat(60) + '\n');

      // 학습 모듈로 이동
      await page.locator('.nav-tab[data-nav="modules"]').click();
      await sleep(1500);

      // 모듈 선택
      const moduleCard = page.locator('.module-card').nth(moduleIndex);
      const isLocked = await moduleCard.evaluate(el => el.classList.contains('locked'));

      if (isLocked) {
        console.log(`⚠️ 모듈 ${moduleIndex + 1}이 잠겨있습니다. 이전 모듈을 먼저 완료해야 합니다.\n`);
        continue;
      }

      const moduleTitle = await moduleCard.locator('.module-card-title').textContent();
      console.log(`📖 "${moduleTitle}" 학습 중...\n`);
      await moduleCard.click();
      await sleep(2000);

      // 설명 읽기
      console.log('📖 설명 확인...');
      const explanation = await page.locator('#explanation-content').textContent();
      console.log(`   ${explanation?.slice(0, 150)}...\n`);
      await sleep(1500);

      // 예시 확인
      console.log('📝 예시 확인...');
      await page.locator('.tab-button[data-tab="examples"]').click();
      await sleep(1500);

      // 실습
      console.log('✍️ 실습 진행...');
      await page.locator('.tab-button[data-tab="practice"]').click();
      await sleep(1500);

      // 연습 과제 확인
      const instruction = await page.locator('#practice-instruction').textContent();
      console.log(`   과제: ${instruction?.slice(0, 100)}...\n`);

      // 모듈별 맞춤 프롬프트 작성
      let prompt = '';
      if (moduleIndex === 0) {
        prompt = `제주도 3일 여행 일정을 추천해주세요.

**조건**:
- 인원: 커플 2명
- 시기: 4월 봄
- 관심사: 자연, 맛집, 카페
- 이동: 렌터카

일자별로 정리해주세요.`;
      } else if (moduleIndex === 1) {
        prompt = `당신은 10년 경력의 프로 요리사입니다.

요리 초보인 저에게 맛있는 된장찌개 만드는 법을 알려주세요.

**요청사항**:
1. 재료 목록 (2인분)
2. 단계별 조리법
3. 초보자 주의사항
4. 맛있게 만드는 팁

친절하게 설명해주세요.`;
      } else {
        prompt = `다음 조건에 맞는 Python 함수를 작성해주세요.

**기능**: 주어진 숫자 리스트에서 짝수만 필터링

**입력**: 정수 리스트 (예: [1, 2, 3, 4, 5, 6])
**출력**: 짝수만 포함된 리스트 (예: [2, 4, 6])

**요구사항**:
- 함수명: filter_even_numbers
- 빈 리스트 입력 시 빈 리스트 반환
- 주석으로 설명 포함

코드와 사용 예시를 함께 보여주세요.`;
      }

      await page.locator('#prompt-input').fill(prompt);
      console.log('   프롬프트 작성 완료!');
      await sleep(1000);

      // 전송
      console.log('🚀 Ollama에 전송...');
      await page.locator('#submit-prompt').click();

      // 응답 대기
      process.stdout.write('   응답 대기 중');
      let responseReceived = false;
      for (let i = 0; i < 60; i++) {
        await sleep(1000);
        const hasPlaceholder = await page.locator('.response-placeholder').count();
        const responseText = await page.locator('#response-text').textContent();

        if (hasPlaceholder === 0 && responseText && responseText.length > 50) {
          responseReceived = true;
          console.log(' ✅');
          console.log(`\n📬 응답 수신 (${responseText.length}자)`);
          console.log('─'.repeat(50));
          console.log(responseText.slice(0, 400) + '...');
          console.log('─'.repeat(50) + '\n');
          break;
        }
        process.stdout.write('.');
      }

      if (!responseReceived) {
        console.log(' ⚠️ 타임아웃\n');
      }

      await sleep(2000);

      // 자기 평가
      const evalForm = page.locator('#evaluation-form');
      if (await evalForm.isVisible()) {
        console.log('📝 자기 평가...');

        // 5점 선택
        await page.locator('.rating-btn[data-score="5"]').click();
        await sleep(500);

        // 체크리스트 전체 선택
        const checkItems = page.locator('.checklist-item');
        const checkCount = await checkItems.count();
        for (let i = 0; i < checkCount; i++) {
          await checkItems.nth(i).click();
          await sleep(300);
        }

        // 완료
        await page.locator('#complete-exercise').click();
        await sleep(2000);
        console.log('   ✅ 모듈 완료!\n');
      }

      // 진행률 확인
      await page.locator('.nav-tab[data-nav="dashboard"]').click();
      await sleep(1000);
      const progress = await page.locator('#total-progress').textContent();
      const completed = await page.locator('#stat-completed').textContent();
      console.log(`📊 현재 진행률: ${progress} (완료: ${completed}개)\n`);

      await sleep(1500);
    }

    // 최종 결과
    console.log('═'.repeat(60));
    console.log('🎉 모든 학습이 완료되었습니다!');
    console.log('═'.repeat(60) + '\n');

    const finalProgress = await page.locator('#total-progress').textContent();
    const finalCompleted = await page.locator('#stat-completed').textContent();
    const avgScore = await page.locator('#stat-avg-score').textContent();

    console.log('📊 최종 학습 현황:');
    console.log(`   ✅ 진행률: ${finalProgress}`);
    console.log(`   ✅ 완료 모듈: ${finalCompleted}개`);
    console.log(`   ⭐ 평균 점수: ${avgScore}\n`);

    console.log('   15초 동안 결과를 확인하세요...\n');
    await sleep(15000);

  } catch (error) {
    console.error('❌ 오류:', error);
    await sleep(5000);
  } finally {
    await browser.close();
    console.log('👋 학습 세션을 종료합니다.');
  }
}

learningSession3();
