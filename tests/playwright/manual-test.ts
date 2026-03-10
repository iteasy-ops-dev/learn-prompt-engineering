import { chromium } from '@playwright/test';

async function sleep(ms: number) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

async function manualTest() {
  console.log('🚀 브라우저를 시작합니다...\n');

  const browser = await chromium.launch({
    headless: false,
    slowMo: 500  // 각 동작 사이에 500ms 대기
  });

  const page = await browser.newPage({ viewport: { width: 1400, height: 900 } });

  try {
    // 1. 대시보드 로딩
    console.log('📍 1. 대시보드 페이지 로딩...');
    await page.goto('http://localhost:5173');
    await sleep(2000);
    console.log('   ✅ 대시보드가 로드되었습니다.\n');

    // 2. 헤더 확인
    console.log('📍 2. 헤더 네비게이션 확인...');
    await page.locator('.header').highlight();
    await sleep(1500);
    console.log('   ✅ 헤더가 표시됩니다.\n');

    // 3. 사이드바 확인
    console.log('📍 3. 사이드바 모듈 목록 확인...');
    await page.locator('.sidebar').highlight();
    await sleep(1500);
    console.log('   ✅ 사이드바에 모듈 목록이 표시됩니다.\n');

    // 4. 진행률 카드 확인
    console.log('📍 4. 진행률 카드 확인...');
    await page.locator('.progress-card').highlight();
    await sleep(1500);
    console.log('   ✅ 진행률 카드가 표시됩니다.\n');

    // 5. 학습 모듈 탭 클릭
    console.log('📍 5. "학습 모듈" 탭 클릭...');
    await page.locator('.nav-tab[data-nav="modules"]').highlight();
    await sleep(1000);
    await page.locator('.nav-tab[data-nav="modules"]').click();
    await sleep(2000);
    console.log('   ✅ 학습 모듈 목록 페이지로 이동했습니다.\n');

    // 6. 모듈 카드 확인
    console.log('📍 6. 모듈 카드들 확인...');
    const moduleCards = page.locator('.module-card');
    const count = await moduleCards.count();
    console.log(`   📦 총 ${count}개의 모듈 카드가 있습니다.`);
    await moduleCards.first().highlight();
    await sleep(1500);
    console.log('   ✅ 모듈 카드가 표시됩니다.\n');

    // 7. 첫 번째 모듈 클릭
    console.log('📍 7. 첫 번째 모듈 클릭...');
    const firstModule = page.locator('.module-card:not(.locked)').first();
    await firstModule.highlight();
    await sleep(1000);
    await firstModule.click();
    await sleep(2000);
    console.log('   ✅ 모듈 상세 페이지로 이동했습니다.\n');

    // 8. 탭 확인
    console.log('📍 8. 탭 버튼들 확인 (설명 | 예시 | 실습)...');
    await page.locator('.tabs').highlight();
    await sleep(1500);
    console.log('   ✅ 3개의 탭이 표시됩니다.\n');

    // 9. 예시 탭 클릭
    console.log('📍 9. "예시" 탭 클릭...');
    await page.locator('.tab-button[data-tab="examples"]').click();
    await sleep(2000);
    console.log('   ✅ 예시 탭 내용이 표시됩니다.\n');

    // 10. 실습 탭 클릭
    console.log('📍 10. "실습" 탭 클릭...');
    await page.locator('.tab-button[data-tab="practice"]').click();
    await sleep(2000);
    console.log('   ✅ 실습 탭 내용이 표시됩니다.\n');

    // 11. 프롬프트 입력
    console.log('📍 11. 프롬프트 입력창 확인 및 텍스트 입력...');
    await page.locator('#prompt-input').highlight();
    await sleep(1000);
    await page.locator('#prompt-input').fill('안녕하세요, 테스트 프롬프트입니다.');
    await sleep(2000);
    console.log('   ✅ 프롬프트가 입력되었습니다.\n');

    // 12. 힌트 패널 토글
    console.log('📍 12. 힌트 패널 열기...');
    await page.locator('#hint-toggle').highlight();
    await sleep(1000);
    await page.locator('#hint-toggle').click();
    await sleep(2000);
    console.log('   ✅ 힌트 패널이 열렸습니다.\n');

    // 13. 뒤로 가기
    console.log('📍 13. 모듈 목록으로 돌아가기...');
    await page.locator('#back-to-modules').highlight();
    await sleep(1000);
    await page.locator('#back-to-modules').click();
    await sleep(2000);
    console.log('   ✅ 모듈 목록으로 돌아왔습니다.\n');

    // 14. 대시보드로 이동
    console.log('📍 14. 대시보드로 이동...');
    await page.locator('.nav-tab[data-nav="dashboard"]').click();
    await sleep(2000);
    console.log('   ✅ 대시보드로 돌아왔습니다.\n');

    // 15. 연결 상태 확인
    console.log('📍 15. Ollama 연결 상태 확인...');
    await page.locator('.connection-status').highlight();
    await sleep(2000);
    const connectionText = await page.locator('#connection-text').textContent();
    console.log(`   📡 연결 상태: ${connectionText}\n`);

    console.log('🎉 모든 수동 테스트가 완료되었습니다!');
    console.log('   브라우저 창을 확인하세요. 5초 후 종료됩니다...\n');
    await sleep(5000);

  } catch (error) {
    console.error('❌ 테스트 중 오류 발생:', error);
  } finally {
    await browser.close();
    console.log('👋 브라우저를 종료했습니다.');
  }
}

manualTest();
