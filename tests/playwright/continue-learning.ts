import { chromium } from '@playwright/test';

async function sleep(ms: number) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

async function continueLearning() {
  console.log('🎓 학습을 이어서 진행합니다!\n');

  const browser = await chromium.launch({
    headless: false,
    slowMo: 200
  });

  const context = await browser.newContext({ viewport: { width: 1400, height: 900 } });
  const page = await context.newPage();

  try {
    await page.goto('http://localhost:5173');
    await sleep(2000);

    // 현재 진행률 확인
    let progress = await page.locator('#total-progress').textContent();
    console.log(`📊 현재 진행률: ${progress}\n`);

    // 모듈 2 학습
    console.log('═'.repeat(60));
    console.log('📚 모듈 2: "좋은 프롬프트의 조건" 학습');
    console.log('═'.repeat(60) + '\n');

    await page.locator('.nav-tab[data-nav="modules"]').click();
    await sleep(1500);

    // 두 번째 모듈 클릭
    const module2 = page.locator('.module-card').nth(1);
    const isLocked = await module2.evaluate(el => el.classList.contains('locked'));

    if (isLocked) {
      console.log('⚠️ 모듈 2가 잠겨있습니다. 먼저 모듈 1을 완료합니다.\n');

      // 모듈 1 빠르게 완료
      const module1 = page.locator('.module-card').first();
      await module1.click();
      await sleep(1500);

      await page.locator('.tab-button[data-tab="practice"]').click();
      await sleep(1000);

      await page.locator('#prompt-input').fill('제주도 3일 여행 일정을 추천해주세요. 커플 여행이고 4월에 갑니다. 자연경관과 맛집 위주로 알려주세요.');
      await page.locator('#submit-prompt').click();

      console.log('   모듈 1 프롬프트 전송 중...');
      await sleep(5000);

      // 평가 폼이 보이면 완료
      const evalForm = page.locator('#evaluation-form');
      await evalForm.waitFor({ state: 'visible', timeout: 30000 }).catch(() => {});

      if (await evalForm.isVisible()) {
        await page.locator('.rating-btn[data-score="5"]').click();
        const checks = page.locator('.checklist-item');
        for (let i = 0; i < await checks.count(); i++) {
          await checks.nth(i).click();
          await sleep(200);
        }
        await page.locator('#complete-exercise').click();
        await sleep(2000);
        console.log('   ✅ 모듈 1 완료!\n');
      }

      // 다시 모듈 목록으로
      await page.locator('.nav-tab[data-nav="modules"]').click();
      await sleep(1500);
    }

    // 모듈 2 열기
    await page.locator('.module-card').nth(1).click();
    await sleep(2000);

    const title = await page.locator('#module-detail-title').textContent();
    console.log(`📖 "${title}" 학습 시작\n`);

    // 설명 읽기
    console.log('📖 핵심 내용:');
    const content = await page.locator('#explanation-content').textContent();
    const sentences = content?.split('.').slice(0, 5).join('.') + '.';
    console.log(`   ${sentences}\n`);
    await sleep(2000);

    // 팁
    console.log('💡 팁:');
    const tips = await page.locator('#tips-list li').allTextContents();
    tips.forEach((t, i) => console.log(`   ${i+1}. ${t}`));
    console.log('');

    // 실습 탭
    await page.locator('.tab-button[data-tab="practice"]').click();
    await sleep(1500);

    const task = await page.locator('#practice-instruction').textContent();
    console.log('📋 과제:');
    console.log(`   ${task?.slice(0, 200)}...\n`);

    // 프롬프트 작성
    const prompt = `다음 회의록을 정리해주세요.

**회의 정보**:
- 회의명: 2024년 1분기 프로젝트 킥오프
- 일시: 2024년 1월 15일 오후 2시
- 참석자: 김팀장, 이대리, 박사원

**회의 내용**:
1. 프로젝트 목표 공유
2. 일정 및 마일스톤 확정
3. 역할 분담 논의
4. 다음 회의 일정

**출력 형식**:
- 회의 요약 (3줄 이내)
- 주요 결정 사항 (불릿 포인트)
- 액션 아이템 (담당자, 기한 포함)
- 다음 회의 일정

깔끔하게 정리해주세요.`;

    console.log('✍️ 프롬프트 작성:');
    console.log('─'.repeat(50));
    console.log(prompt);
    console.log('─'.repeat(50) + '\n');

    await page.locator('#prompt-input').fill(prompt);
    await sleep(1000);

    console.log('🚀 전송 중...');
    await page.locator('#submit-prompt').click();

    // 응답 대기
    process.stdout.write('⏳ 응답 대기');
    for (let i = 0; i < 90; i++) {
      await sleep(1000);
      const placeholder = await page.locator('.response-placeholder').count();
      const text = await page.locator('#response-text').textContent();

      if (placeholder === 0 && text && text.length > 100) {
        console.log(' ✅\n');
        console.log('📬 AI 응답:');
        console.log('─'.repeat(50));
        console.log(text.slice(0, 600));
        console.log('─'.repeat(50) + '\n');
        break;
      }
      if (i % 3 === 0) process.stdout.write('.');
    }

    await sleep(3000);

    // 평가
    const evalForm = page.locator('#evaluation-form');
    if (await evalForm.isVisible()) {
      console.log('📝 자기 평가 진행...');
      await page.locator('.rating-btn[data-score="5"]').click();

      const checks = page.locator('.checklist-item');
      for (let i = 0; i < await checks.count(); i++) {
        await checks.nth(i).click();
        await sleep(300);
      }

      await page.locator('#complete-exercise').click();
      await sleep(2000);
      console.log('   ✅ 모듈 2 완료!\n');
    }

    // 모듈 3
    console.log('═'.repeat(60));
    console.log('📚 모듈 3 학습');
    console.log('═'.repeat(60) + '\n');

    await page.locator('.nav-tab[data-nav="modules"]').click();
    await sleep(1500);

    const module3 = page.locator('.module-card').nth(2);
    if (await module3.evaluate(el => !el.classList.contains('locked'))) {
      await module3.click();
      await sleep(2000);

      const title3 = await page.locator('#module-detail-title').textContent();
      console.log(`📖 "${title3}" 학습\n`);

      await page.locator('.tab-button[data-tab="practice"]').click();
      await sleep(1500);

      const prompt3 = `당신은 Python 전문 개발자입니다.

다음 요구사항에 맞는 함수를 작성해주세요:

**함수명**: calculate_average
**기능**: 숫자 리스트의 평균을 계산

**요구사항**:
1. 빈 리스트 입력 시 0 반환
2. 소수점 둘째자리까지 반올림
3. 타입 힌트 사용
4. docstring 포함

**출력**: 코드와 테스트 예시`;

      await page.locator('#prompt-input').fill(prompt3);
      console.log('✍️ 프롬프트 작성 완료');
      await sleep(1000);

      console.log('🚀 전송 중...');
      await page.locator('#submit-prompt').click();

      process.stdout.write('⏳ 응답 대기');
      for (let i = 0; i < 90; i++) {
        await sleep(1000);
        const placeholder = await page.locator('.response-placeholder').count();
        const text = await page.locator('#response-text').textContent();

        if (placeholder === 0 && text && text.length > 100) {
          console.log(' ✅\n');
          console.log('📬 AI 응답:');
          console.log('─'.repeat(50));
          console.log(text.slice(0, 600));
          console.log('─'.repeat(50) + '\n');
          break;
        }
        if (i % 3 === 0) process.stdout.write('.');
      }

      await sleep(3000);

      const evalForm3 = page.locator('#evaluation-form');
      if (await evalForm3.isVisible()) {
        console.log('📝 자기 평가...');
        await page.locator('.rating-btn[data-score="5"]').click();
        const checks = page.locator('.checklist-item');
        for (let i = 0; i < await checks.count(); i++) {
          await checks.nth(i).click();
          await sleep(300);
        }
        await page.locator('#complete-exercise').click();
        await sleep(2000);
        console.log('   ✅ 모듈 3 완료!\n');
      }
    } else {
      console.log('⚠️ 모듈 3이 아직 잠겨있습니다.\n');
    }

    // 최종 결과
    await page.locator('.nav-tab[data-nav="dashboard"]').click();
    await sleep(2000);

    console.log('═'.repeat(60));
    console.log('🎉 학습 세션 완료!');
    console.log('═'.repeat(60) + '\n');

    progress = await page.locator('#total-progress').textContent();
    const completed = await page.locator('#stat-completed').textContent();
    const avgScore = await page.locator('#stat-avg-score').textContent();

    console.log('📊 최종 결과:');
    console.log(`   ✅ 진행률: ${progress}`);
    console.log(`   ✅ 완료: ${completed}개 모듈`);
    console.log(`   ⭐ 평균 점수: ${avgScore}\n`);

    console.log('   20초 후 종료됩니다...\n');
    await sleep(20000);

  } catch (error) {
    console.error('❌ 오류:', error);
    await sleep(5000);
  } finally {
    await browser.close();
    console.log('👋 종료합니다.');
  }
}

continueLearning();
