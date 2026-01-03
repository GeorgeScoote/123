import { createContext, ReactNode, useCallback, useContext, useMemo, useState } from 'react';

export type Lang = 'en' | 'zh';

type Dict = Record<string, { en: string; zh: string }>;

const dict: Dict = {
  // Nav / common
  'app.brand': { en: 'Emotion AI · fhEVM', zh: '情感 AI · fhEVM' },
  'app.subtitle': { en: 'Local demo (Hardhat)', zh: '本地演示（Hardhat）' },
  'nav.dashboard': { en: 'Dashboard', zh: '总览' },
  'nav.analyze': { en: 'Analyze', zh: '分析' },
  'nav.history': { en: 'History', zh: '历史' },
  'nav.insights': { en: 'Insights', zh: '洞察' },
  'nav.personas': { en: 'Personas', zh: '画像' },
  'nav.modelLab': { en: 'Model Lab', zh: '模型实验室' },
  'nav.team': { en: 'Team Console', zh: '团队控制台' },
  'nav.settings': { en: 'Settings', zh: '设置' },
  'common.copyTx': { en: 'Copy tx', zh: '复制交易哈希' },
  'common.clear': { en: 'Clear', zh: '清空' },
  'common.connected': { en: 'Connected', zh: '已连接' },
  'common.disconnected': { en: 'Disconnected', zh: '未连接' },
  'common.contract': { en: 'Contract', zh: '合约' },

  // Titles
  'title.dashboard': { en: 'Dashboard', zh: '总览' },
  'title.analyze': { en: 'Analyze', zh: '分析' },
  'title.history': { en: 'History', zh: '历史' },
  'title.insights': { en: 'Insights (BI)', zh: '洞察（BI 面板）' },
  'title.personas': { en: 'Personas', zh: '用户画像' },
  'title.modelLab': { en: 'Model Lab', zh: '模型实验室' },
  'title.team': { en: 'Team Console', zh: '团队控制台' },
  'title.settings': { en: 'Settings', zh: '设置' },

  // Settings
  'settings.networkHint': {
    en: "If MetaMask can’t connect, it’s almost always a network mismatch.",
    zh: '如果 MetaMask 连接不上，通常是网络不匹配。'
  },
  'settings.switchBtn': { en: 'Switch to Localhost 8545', zh: '切换到本地链（8545）' },

  // Analyze
  'analyze.connect': { en: 'Connect MetaMask', zh: '连接 MetaMask' },
  'analyze.disconnect': { en: 'Disconnect', zh: '断开连接' },
  'analyze.switchNetwork': { en: 'Switch network', zh: '切换网络' },
  'analyze.run': { en: 'Run inference', zh: '运行推理' },
  'analyze.textLabel': { en: 'Input text (local only)', zh: '输入文本（仅本地）' },
  'analyze.featureLabel': { en: 'Local feature vector (demo)', zh: '本地特征向量（演示）' },

  // History
  'history.storedLocally': { en: 'Stored locally. Useful for demos and UX flow.', zh: '本地存储。用于演示与产品流程。' }
};

const KEY = 'emotion_ai_lang_v1';

type Ctx = {
  lang: Lang;
  setLang: (l: Lang) => void;
  t: (key: string) => string;
};

const I18nContext = createContext<Ctx | null>(null);

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>(() => {
    const saved = localStorage.getItem(KEY);
    return saved === 'zh' ? 'zh' : 'en';
  });

  const setLang = useCallback((l: Lang) => {
    setLangState(l);
    localStorage.setItem(KEY, l);
  }, []);

  const t = useCallback(
    (key: string) => {
      const item = dict[key];
      if (!item) return key;
      return item[lang] ?? item.en;
    },
    [lang]
  );

  const value = useMemo(() => ({ lang, setLang, t }), [lang, setLang, t]);

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n() {
  const ctx = useContext(I18nContext);
  if (!ctx) throw new Error('useI18n must be used within LanguageProvider');
  return ctx;
}
