/**
 * 레이아웃 컴포넌트
 *
 * 애플리케이션의 구조적 레이아웃을 정의하는 컴포넌트들입니다.
 * 헤더, 사이드바, 메인 콘텐츠, 푸터 등의 레이아웃 요소와
 * 그리드 시스템, 컨테이너 등을 포함합니다.
 *
 * @see specs/05-ui-ux.md
 */
import {
  layout,
  spacing,
  type BreakpointKey,
} from './designSystem';

// ============================================================================
// 타입 정의 (Type Definitions)
// ============================================================================

/**
 * 네비게이션 항목
 */
export interface NavItem {
  label: string;
  href: string;
  active?: boolean;
  icon?: string;
}

/**
 * 로고 설정
 */
export interface LogoConfig {
  text?: string;
  href?: string;
  imageUrl?: string;
  alt?: string;
}

/**
 * 사용자 정보 설정
 */
export interface UserConfig {
  username: string;
  avatarUrl?: string;
  onLogout?: () => void;
}

/**
 * 링크 설정
 */
export interface LinkConfig {
  label: string;
  href: string;
  external?: boolean;
}

/**
 * 반응형 패딩 설정
 */
export interface ResponsivePadding {
  base?: string;
  sm?: string;
  md?: string;
  lg?: string;
  xl?: string;
}

/**
 * 반응형 컬럼 설정
 */
export interface ResponsiveColumns {
  base?: number;
  sm?: number;
  md?: number;
  lg?: number;
  xl?: number;
}

/**
 * 반응형 브레이크포인트 설정
 */
export interface ResponsiveBreakpoints {
  hideSidebar?: BreakpointKey;
  stackLayout?: BreakpointKey;
}

// ============================================================================
// 헤더 설정 (Header Config)
// ============================================================================

/**
 * 헤더 컴포넌트 설정
 */
export interface HeaderConfig {
  height: string;
  position: 'fixed' | 'sticky' | 'static';
  zIndex: number;
  logo?: LogoConfig;
  navItems?: NavItem[];
  user?: UserConfig;
  ariaRole: string;
}

/**
 * 헤더 설정 옵션
 */
export interface HeaderOptions {
  height?: string;
  position?: 'fixed' | 'sticky' | 'static';
  zIndex?: number;
  logo?: LogoConfig;
  navItems?: NavItem[];
  user?: UserConfig;
}

/**
 * 헤더 설정 생성
 */
export function createHeaderConfig(options: HeaderOptions = {}): HeaderConfig {
  return {
    height: options.height ?? layout.header.height,
    position: options.position ?? 'fixed',
    zIndex: options.zIndex ?? 1000,
    logo: options.logo,
    navItems: options.navItems,
    user: options.user,
    ariaRole: 'banner',
  };
}

// ============================================================================
// 사이드바 설정 (Sidebar Config)
// ============================================================================

/**
 * 사이드바 컴포넌트 설정
 */
export interface SidebarConfig {
  width: string;
  collapsedWidth: string;
  position: 'left' | 'right';
  collapsible: boolean;
  overlay: boolean;
  mobileBreakpoint: BreakpointKey;
  hideOnMobile: boolean;
  isNavigation: boolean;
  ariaRole: string;
}

/**
 * 사이드바 설정 옵션
 */
export interface SidebarOptions {
  width?: string;
  collapsedWidth?: string;
  position?: 'left' | 'right';
  collapsible?: boolean;
  overlay?: boolean;
  mobileBreakpoint?: BreakpointKey;
  hideOnMobile?: boolean;
  isNavigation?: boolean;
}

/**
 * 사이드바 설정 생성
 */
export function createSidebarConfig(options: SidebarOptions = {}): SidebarConfig {
  const isNavigation = options.isNavigation ?? false;

  return {
    width: options.width ?? layout.sidebar.width,
    collapsedWidth: options.collapsedWidth ?? '64px',
    position: options.position ?? 'left',
    collapsible: options.collapsible ?? false,
    overlay: options.overlay ?? false,
    mobileBreakpoint: options.mobileBreakpoint ?? 'md',
    hideOnMobile: options.hideOnMobile ?? false,
    isNavigation,
    ariaRole: isNavigation ? 'navigation' : 'complementary',
  };
}

/**
 * 사이드바 상태
 */
export interface SidebarState {
  isCollapsed: boolean;
  isHidden: boolean;
  currentWidth: string;
}

/**
 * 사이드바 상태 옵션
 */
export interface SidebarStateOptions {
  isCollapsed?: boolean;
  isHidden?: boolean;
  width?: string;
  collapsedWidth?: string;
}

/**
 * 사이드바 상태 계산
 */
export function getSidebarState(options: SidebarStateOptions = {}): SidebarState {
  const isCollapsed = options.isCollapsed ?? false;
  const isHidden = options.isHidden ?? false;
  const width = options.width ?? layout.sidebar.width;
  const collapsedWidth = options.collapsedWidth ?? '64px';

  let currentWidth: string;

  if (isHidden) {
    currentWidth = '0';
  } else if (isCollapsed) {
    currentWidth = collapsedWidth;
  } else {
    currentWidth = width;
  }

  return {
    isCollapsed,
    isHidden,
    currentWidth,
  };
}

// ============================================================================
// 메인 콘텐츠 설정 (Main Content Config)
// ============================================================================

/**
 * 메인 콘텐츠 컴포넌트 설정
 */
export interface MainContentConfig {
  maxWidth: string;
  centered: boolean;
  fullWidth: boolean;
  padding?: {
    x?: string;
    y?: string;
  };
  responsivePadding?: ResponsivePadding;
  ariaRole: string;
}

/**
 * 메인 콘텐츠 설정 옵션
 */
export interface MainContentOptions {
  maxWidth?: string;
  centered?: boolean;
  fullWidth?: boolean;
  padding?: {
    x?: string;
    y?: string;
  };
  responsivePadding?: ResponsivePadding;
}

/**
 * 메인 콘텐츠 설정 생성
 */
export function createMainContentConfig(
  options: MainContentOptions = {}
): MainContentConfig {
  const fullWidth = options.fullWidth ?? false;

  return {
    maxWidth: fullWidth ? '100%' : (options.maxWidth ?? layout.content.maxWidth),
    centered: options.centered ?? true,
    fullWidth,
    padding: options.padding,
    responsivePadding: options.responsivePadding,
    ariaRole: 'main',
  };
}

/**
 * 콘텐츠 너비 계산 옵션
 */
export interface ContentWidthOptions {
  hasSidebar: boolean;
  sidebarWidth?: string;
  sidebarPosition?: 'left' | 'right';
}

/**
 * 사이드바를 고려한 콘텐츠 너비 계산
 */
export function calculateContentWidth(options: ContentWidthOptions): string {
  if (!options.hasSidebar) {
    return '100%';
  }

  const sidebarWidth = options.sidebarWidth ?? layout.sidebar.width;
  return `calc(100% - ${sidebarWidth})`;
}

// ============================================================================
// 푸터 설정 (Footer Config)
// ============================================================================

/**
 * 푸터 컴포넌트 설정
 */
export interface FooterConfig {
  height: string;
  position: 'static' | 'sticky';
  links?: LinkConfig[];
  copyright?: string;
  ariaRole: string;
}

/**
 * 푸터 설정 옵션
 */
export interface FooterOptions {
  height?: string;
  position?: 'static' | 'sticky';
  links?: LinkConfig[];
  copyright?: string;
}

/**
 * 푸터 설정 생성
 */
export function createFooterConfig(options: FooterOptions = {}): FooterConfig {
  return {
    height: options.height ?? '48px',
    position: options.position ?? 'static',
    links: options.links,
    copyright: options.copyright,
    ariaRole: 'contentinfo',
  };
}

// ============================================================================
// 페이지 레이아웃 설정 (Page Layout Config)
// ============================================================================

/**
 * 페이지 레이아웃 컴포넌트 설정
 */
export interface PageLayoutConfig {
  hasHeader: boolean;
  hasFooter: boolean;
  hasSidebar: boolean;
  header?: HeaderConfig;
  sidebar?: SidebarConfig;
  footer?: FooterConfig;
  mainContent?: MainContentConfig;
  minHeight: string;
  responsiveBreakpoints?: ResponsiveBreakpoints;
}

/**
 * 페이지 레이아웃 설정 옵션
 */
export interface PageLayoutOptions {
  hasHeader?: boolean;
  hasFooter?: boolean;
  hasSidebar?: boolean;
  header?: HeaderConfig;
  sidebar?: SidebarConfig;
  footer?: FooterConfig;
  mainContent?: MainContentConfig;
  responsiveBreakpoints?: ResponsiveBreakpoints;
}

/**
 * 페이지 레이아웃 설정 생성
 */
export function createPageLayoutConfig(
  options: PageLayoutOptions = {}
): PageLayoutConfig {
  return {
    hasHeader: options.hasHeader ?? true,
    hasFooter: options.hasFooter ?? true,
    hasSidebar: options.hasSidebar ?? false,
    header: options.header,
    sidebar: options.sidebar,
    footer: options.footer,
    mainContent: options.mainContent,
    minHeight: '100vh',
    responsiveBreakpoints: options.responsiveBreakpoints,
  };
}

/**
 * 레이아웃 스타일
 */
export interface LayoutStyles {
  mainPaddingTop: string;
  mainMarginLeft: string;
  mainMarginRight: string;
  minContentHeight: string;
}

/**
 * 레이아웃 스타일 옵션
 */
export interface LayoutStylesOptions {
  hasHeader: boolean;
  headerHeight?: string;
  hasSidebar: boolean;
  sidebarWidth?: string;
  sidebarPosition?: 'left' | 'right';
  hasFooter: boolean;
  footerHeight?: string;
}

/**
 * 레이아웃 스타일 계산
 */
export function getLayoutStyles(options: LayoutStylesOptions): LayoutStyles {
  const headerHeight = options.hasHeader ? (options.headerHeight ?? '0') : '0';
  const footerHeight = options.hasFooter ? (options.footerHeight ?? '0') : '0';

  let mainMarginLeft = '0';
  let mainMarginRight = '0';

  if (options.hasSidebar && options.sidebarWidth) {
    if (options.sidebarPosition === 'right') {
      mainMarginRight = options.sidebarWidth;
    } else {
      mainMarginLeft = options.sidebarWidth;
    }
  }

  // 콘텐츠 최소 높이 계산
  const heightParts: string[] = [];
  if (options.hasHeader && headerHeight !== '0') {
    heightParts.push(headerHeight);
  }
  if (options.hasFooter && footerHeight !== '0') {
    heightParts.push(footerHeight);
  }

  let minContentHeight: string;
  if (heightParts.length === 0) {
    minContentHeight = '100vh';
  } else {
    minContentHeight = `calc(100vh - ${heightParts.join(' - ')})`;
  }

  return {
    mainPaddingTop: headerHeight,
    mainMarginLeft,
    mainMarginRight,
    minContentHeight,
  };
}

// ============================================================================
// 그리드 시스템 (Grid System)
// ============================================================================

/**
 * 그리드 설정
 */
export interface GridConfig {
  columns: number;
  gap: string;
  rowGap?: string;
  responsiveColumns?: ResponsiveColumns;
}

/**
 * 그리드 설정 옵션
 */
export interface GridOptions {
  columns?: number;
  gap?: string;
  rowGap?: string;
  responsiveColumns?: ResponsiveColumns;
}

/**
 * 그리드 설정 생성
 */
export function createGridConfig(options: GridOptions = {}): GridConfig {
  return {
    columns: options.columns ?? 12,
    gap: options.gap ?? spacing['4'],
    rowGap: options.rowGap,
    responsiveColumns: options.responsiveColumns,
  };
}

// ============================================================================
// 컨테이너 (Container)
// ============================================================================

/**
 * 컨테이너 사이즈
 */
export type ContainerSize = 'sm' | 'md' | 'lg' | 'xl' | 'full';

/**
 * 컨테이너 설정
 */
export interface ContainerConfig {
  maxWidth: string;
  centered: boolean;
  padding: string;
  size?: ContainerSize;
  fluid: boolean;
  responsivePadding?: ResponsivePadding;
}

/**
 * 컨테이너 설정 옵션
 */
export interface ContainerOptions {
  maxWidth?: string;
  centered?: boolean;
  padding?: string;
  size?: ContainerSize;
  fluid?: boolean;
  responsivePadding?: ResponsivePadding;
}

/**
 * 사이즈별 최대 너비 매핑
 */
const containerSizeMap: Record<ContainerSize, string> = {
  sm: '640px',
  md: '768px',
  lg: '1024px',
  xl: '1280px',
  full: '100%',
};

/**
 * 컨테이너 설정 생성
 */
export function createContainerConfig(
  options: ContainerOptions = {}
): ContainerConfig {
  const fluid = options.fluid ?? false;
  let maxWidth: string;

  if (fluid) {
    maxWidth = '100%';
  } else if (options.size) {
    maxWidth = containerSizeMap[options.size];
  } else {
    maxWidth = options.maxWidth ?? layout.content.maxWidth;
  }

  return {
    maxWidth,
    centered: options.centered ?? true,
    padding: options.padding ?? spacing['4'],
    size: options.size,
    fluid,
    responsivePadding: options.responsivePadding,
  };
}
