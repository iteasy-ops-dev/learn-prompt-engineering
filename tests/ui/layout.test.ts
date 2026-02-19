/**
 * 레이아웃 컴포넌트 테스트
 *
 * 헤더, 사이드바, 메인 콘텐츠, 푸터 등 레이아웃 관련
 * 컴포넌트들의 속성과 스타일을 검증합니다.
 *
 * @see specs/05-ui-ux.md
 */
import { describe, it, expect } from 'vitest';
import {
  createHeaderConfig,
  createSidebarConfig,
  createMainContentConfig,
  createFooterConfig,
  createPageLayoutConfig,
  createGridConfig,
  createContainerConfig,
  getLayoutStyles,
  getSidebarState,
  calculateContentWidth,
  type HeaderConfig,
  type SidebarConfig,
  type MainContentConfig,
  type FooterConfig,
  type PageLayoutConfig,
  type GridConfig,
  type ContainerConfig,
  type SidebarState,
} from '../../src/ui/layout';
import { layout, spacing, breakpoints } from '../../src/ui/designSystem';

// ============================================================================
// 헤더 컴포넌트 테스트
// ============================================================================
describe('Header Component', () => {
  describe('createHeaderConfig', () => {
    it('기본 헤더 설정을 생성해야 함', () => {
      const config = createHeaderConfig();

      expect(config.height).toBe(layout.header.height);
      expect(config.position).toBe('fixed');
      expect(config.zIndex).toBe(1000);
    });

    it('커스텀 높이를 지정할 수 있어야 함', () => {
      const config = createHeaderConfig({ height: '80px' });

      expect(config.height).toBe('80px');
    });

    it('sticky 포지션을 설정할 수 있어야 함', () => {
      const config = createHeaderConfig({ position: 'sticky' });

      expect(config.position).toBe('sticky');
    });

    it('로고 영역 설정을 포함해야 함', () => {
      const config = createHeaderConfig({
        logo: { text: 'Prompt Lab', href: '/' },
      });

      expect(config.logo).toBeDefined();
      expect(config.logo?.text).toBe('Prompt Lab');
      expect(config.logo?.href).toBe('/');
    });

    it('네비게이션 항목을 설정할 수 있어야 함', () => {
      const navItems = [
        { label: '학습', href: '/learn', active: true },
        { label: '기록', href: '/records', active: false },
      ];
      const config = createHeaderConfig({ navItems });

      expect(config.navItems).toHaveLength(2);
      expect(config.navItems?.[0].label).toBe('학습');
      expect(config.navItems?.[0].active).toBe(true);
    });

    it('사용자 정보 영역을 설정할 수 있어야 함', () => {
      const config = createHeaderConfig({
        user: {
          username: 'testuser',
          onLogout: () => {},
        },
      });

      expect(config.user).toBeDefined();
      expect(config.user?.username).toBe('testuser');
    });
  });
});

// ============================================================================
// 사이드바 컴포넌트 테스트
// ============================================================================
describe('Sidebar Component', () => {
  describe('createSidebarConfig', () => {
    it('기본 사이드바 설정을 생성해야 함', () => {
      const config = createSidebarConfig();

      expect(config.width).toBe(layout.sidebar.width);
      expect(config.collapsedWidth).toBe('64px');
      expect(config.position).toBe('left');
    });

    it('오른쪽 사이드바로 설정할 수 있어야 함', () => {
      const config = createSidebarConfig({ position: 'right' });

      expect(config.position).toBe('right');
    });

    it('접기/펼치기 기능을 지원해야 함', () => {
      const config = createSidebarConfig({ collapsible: true });

      expect(config.collapsible).toBe(true);
    });

    it('오버레이 모드를 설정할 수 있어야 함', () => {
      const config = createSidebarConfig({ overlay: true });

      expect(config.overlay).toBe(true);
    });

    it('모바일 브레이크포인트를 설정할 수 있어야 함', () => {
      const config = createSidebarConfig({ mobileBreakpoint: 'lg' });

      expect(config.mobileBreakpoint).toBe('lg');
    });
  });

  describe('getSidebarState', () => {
    it('초기 상태는 expanded여야 함', () => {
      const state = getSidebarState();

      expect(state.isCollapsed).toBe(false);
      expect(state.isHidden).toBe(false);
    });

    it('collapsed 상태를 반환해야 함', () => {
      const state = getSidebarState({ isCollapsed: true });

      expect(state.isCollapsed).toBe(true);
      expect(state.currentWidth).toBe('64px');
    });

    it('hidden 상태를 반환해야 함 (모바일)', () => {
      const state = getSidebarState({ isHidden: true });

      expect(state.isHidden).toBe(true);
      expect(state.currentWidth).toBe('0');
    });

    it('expanded 상태의 width를 반환해야 함', () => {
      const state = getSidebarState({ isCollapsed: false, width: '300px' });

      expect(state.currentWidth).toBe('300px');
    });
  });
});

// ============================================================================
// 메인 콘텐츠 컴포넌트 테스트
// ============================================================================
describe('MainContent Component', () => {
  describe('createMainContentConfig', () => {
    it('기본 콘텐츠 영역 설정을 생성해야 함', () => {
      const config = createMainContentConfig();

      expect(config.maxWidth).toBe(layout.content.maxWidth);
      expect(config.centered).toBe(true);
    });

    it('전체 너비로 설정할 수 있어야 함', () => {
      const config = createMainContentConfig({ fullWidth: true });

      expect(config.fullWidth).toBe(true);
      expect(config.maxWidth).toBe('100%');
    });

    it('패딩을 설정할 수 있어야 함', () => {
      const config = createMainContentConfig({
        padding: { x: spacing['6'], y: spacing['8'] },
      });

      expect(config.padding?.x).toBe(spacing['6']);
      expect(config.padding?.y).toBe(spacing['8']);
    });

    it('반응형 패딩을 지원해야 함', () => {
      const config = createMainContentConfig({
        responsivePadding: {
          base: spacing['4'],
          md: spacing['6'],
          lg: spacing['8'],
        },
      });

      expect(config.responsivePadding).toBeDefined();
      expect(config.responsivePadding?.base).toBe(spacing['4']);
    });
  });

  describe('calculateContentWidth', () => {
    it('사이드바 없이 전체 너비를 계산해야 함', () => {
      const width = calculateContentWidth({ hasSidebar: false });

      expect(width).toBe('100%');
    });

    it('왼쪽 사이드바가 있을 때 너비를 계산해야 함', () => {
      const width = calculateContentWidth({
        hasSidebar: true,
        sidebarWidth: '280px',
        sidebarPosition: 'left',
      });

      expect(width).toBe('calc(100% - 280px)');
    });

    it('사이드바가 접혀있을 때 너비를 계산해야 함', () => {
      const width = calculateContentWidth({
        hasSidebar: true,
        sidebarWidth: '64px',
        sidebarPosition: 'left',
      });

      expect(width).toBe('calc(100% - 64px)');
    });
  });
});

// ============================================================================
// 푸터 컴포넌트 테스트
// ============================================================================
describe('Footer Component', () => {
  describe('createFooterConfig', () => {
    it('기본 푸터 설정을 생성해야 함', () => {
      const config = createFooterConfig();

      expect(config.height).toBeDefined();
      expect(config.position).toBe('static');
    });

    it('sticky 푸터를 설정할 수 있어야 함', () => {
      const config = createFooterConfig({ position: 'sticky' });

      expect(config.position).toBe('sticky');
    });

    it('링크 섹션을 설정할 수 있어야 함', () => {
      const config = createFooterConfig({
        links: [
          { label: '도움말', href: '/help' },
          { label: '피드백', href: '/feedback' },
        ],
      });

      expect(config.links).toHaveLength(2);
    });

    it('저작권 텍스트를 설정할 수 있어야 함', () => {
      const config = createFooterConfig({
        copyright: '© 2026 Prompt Lab',
      });

      expect(config.copyright).toBe('© 2026 Prompt Lab');
    });
  });
});

// ============================================================================
// 페이지 레이아웃 컴포넌트 테스트
// ============================================================================
describe('PageLayout Component', () => {
  describe('createPageLayoutConfig', () => {
    it('기본 페이지 레이아웃을 생성해야 함', () => {
      const config = createPageLayoutConfig();

      expect(config.hasHeader).toBe(true);
      expect(config.hasFooter).toBe(true);
      expect(config.hasSidebar).toBe(false);
    });

    it('헤더 설정을 포함한 레이아웃을 생성해야 함', () => {
      const headerConfig = createHeaderConfig({ height: '72px' });
      const config = createPageLayoutConfig({ header: headerConfig });

      expect(config.header?.height).toBe('72px');
    });

    it('사이드바를 포함한 레이아웃을 생성해야 함', () => {
      const sidebarConfig = createSidebarConfig({ width: '300px' });
      const config = createPageLayoutConfig({
        hasSidebar: true,
        sidebar: sidebarConfig,
      });

      expect(config.hasSidebar).toBe(true);
      expect(config.sidebar?.width).toBe('300px');
    });

    it('전체 레이아웃 스타일을 계산해야 함', () => {
      const config = createPageLayoutConfig({
        hasHeader: true,
        hasSidebar: true,
      });

      expect(config.minHeight).toBe('100vh');
    });
  });

  describe('getLayoutStyles', () => {
    it('헤더만 있는 레이아웃의 콘텐츠 영역 스타일을 반환해야 함', () => {
      const styles = getLayoutStyles({
        hasHeader: true,
        headerHeight: '64px',
        hasSidebar: false,
        hasFooter: false,
      });

      expect(styles.mainPaddingTop).toBe('64px');
      expect(styles.mainMarginLeft).toBe('0');
    });

    it('헤더와 사이드바가 있는 레이아웃의 스타일을 반환해야 함', () => {
      const styles = getLayoutStyles({
        hasHeader: true,
        headerHeight: '64px',
        hasSidebar: true,
        sidebarWidth: '280px',
        sidebarPosition: 'left',
        hasFooter: false,
      });

      expect(styles.mainPaddingTop).toBe('64px');
      expect(styles.mainMarginLeft).toBe('280px');
      expect(styles.mainMarginRight).toBe('0');
    });

    it('오른쪽 사이드바가 있는 레이아웃의 스타일을 반환해야 함', () => {
      const styles = getLayoutStyles({
        hasHeader: false,
        hasSidebar: true,
        sidebarWidth: '280px',
        sidebarPosition: 'right',
        hasFooter: false,
      });

      expect(styles.mainMarginLeft).toBe('0');
      expect(styles.mainMarginRight).toBe('280px');
    });

    it('푸터가 있는 레이아웃의 최소 높이를 계산해야 함', () => {
      const styles = getLayoutStyles({
        hasHeader: true,
        headerHeight: '64px',
        hasSidebar: false,
        hasFooter: true,
        footerHeight: '48px',
      });

      expect(styles.minContentHeight).toBe('calc(100vh - 64px - 48px)');
    });
  });
});

// ============================================================================
// 그리드 시스템 테스트
// ============================================================================
describe('Grid System', () => {
  describe('createGridConfig', () => {
    it('기본 그리드 설정을 생성해야 함', () => {
      const config = createGridConfig();

      expect(config.columns).toBe(12);
      expect(config.gap).toBe(spacing['4']);
    });

    it('커스텀 컬럼 수를 설정할 수 있어야 함', () => {
      const config = createGridConfig({ columns: 6 });

      expect(config.columns).toBe(6);
    });

    it('반응형 컬럼 설정을 지원해야 함', () => {
      const config = createGridConfig({
        responsiveColumns: {
          base: 1,
          sm: 2,
          md: 3,
          lg: 4,
        },
      });

      expect(config.responsiveColumns?.base).toBe(1);
      expect(config.responsiveColumns?.lg).toBe(4);
    });

    it('다양한 gap 크기를 설정할 수 있어야 함', () => {
      const config = createGridConfig({ gap: spacing['6'], rowGap: spacing['8'] });

      expect(config.gap).toBe(spacing['6']);
      expect(config.rowGap).toBe(spacing['8']);
    });
  });
});

// ============================================================================
// 컨테이너 컴포넌트 테스트
// ============================================================================
describe('Container Component', () => {
  describe('createContainerConfig', () => {
    it('기본 컨테이너 설정을 생성해야 함', () => {
      const config = createContainerConfig();

      expect(config.maxWidth).toBe(layout.content.maxWidth);
      expect(config.centered).toBe(true);
      expect(config.padding).toBe(spacing['4']);
    });

    it('사이즈별 최대 너비를 설정할 수 있어야 함', () => {
      const sizes = ['sm', 'md', 'lg', 'xl', 'full'] as const;

      sizes.forEach((size) => {
        const config = createContainerConfig({ size });
        expect(config.size).toBe(size);
      });
    });

    it('반응형 패딩을 지원해야 함', () => {
      const config = createContainerConfig({
        responsivePadding: {
          base: spacing['4'],
          md: spacing['6'],
          lg: spacing['8'],
        },
      });

      expect(config.responsivePadding?.md).toBe(spacing['6']);
    });

    it('fluid 컨테이너 (전체 너비)를 설정할 수 있어야 함', () => {
      const config = createContainerConfig({ fluid: true });

      expect(config.fluid).toBe(true);
      expect(config.maxWidth).toBe('100%');
    });
  });
});

// ============================================================================
// 접근성 테스트
// ============================================================================
describe('Layout Accessibility', () => {
  it('헤더는 적절한 ARIA 역할을 가져야 함', () => {
    const config = createHeaderConfig();

    expect(config.ariaRole).toBe('banner');
  });

  it('사이드바는 적절한 ARIA 역할을 가져야 함', () => {
    const config = createSidebarConfig();

    expect(config.ariaRole).toBe('complementary');
  });

  it('메인 콘텐츠는 적절한 ARIA 역할을 가져야 함', () => {
    const config = createMainContentConfig();

    expect(config.ariaRole).toBe('main');
  });

  it('푸터는 적절한 ARIA 역할을 가져야 함', () => {
    const config = createFooterConfig();

    expect(config.ariaRole).toBe('contentinfo');
  });

  it('네비게이션 영역은 적절한 ARIA 역할을 가져야 함', () => {
    const config = createSidebarConfig({ isNavigation: true });

    expect(config.ariaRole).toBe('navigation');
  });
});

// ============================================================================
// 반응형 동작 테스트
// ============================================================================
describe('Responsive Behavior', () => {
  it('모바일 브레이크포인트에서 사이드바가 숨겨져야 함', () => {
    const config = createSidebarConfig({
      mobileBreakpoint: 'md',
      hideOnMobile: true,
    });

    expect(config.hideOnMobile).toBe(true);
    expect(config.mobileBreakpoint).toBe('md');
  });

  it('모바일에서 사이드바가 오버레이로 표시되어야 함', () => {
    const config = createSidebarConfig({
      overlay: true,
      mobileBreakpoint: 'lg',
    });

    expect(config.overlay).toBe(true);
  });

  it('반응형 레이아웃이 올바른 breakpoint를 사용해야 함', () => {
    const config = createPageLayoutConfig({
      responsiveBreakpoints: {
        hideSidebar: 'md',
        stackLayout: 'sm',
      },
    });

    expect(config.responsiveBreakpoints?.hideSidebar).toBe('md');
    expect(config.responsiveBreakpoints?.stackLayout).toBe('sm');
  });
});
