import { createApp, computed, watch, onUnmounted, ref } from 'vue/dist/vue.esm-bundler.js';
import { resolveEntryId, relatedTerms, domains, plannedTopics, terms, comparisonTablesFor } from './terms.js';
import { guides } from './guides.js';
import modelIndex from './model-atlas/index.json' with { type: 'json' };
import './style.css';

const withdrawnEntries = new Set([
  'commerce/distribution-agreement', 'commerce/channel-allocation',
  'commerce/proof-of-delivery', 'commerce/promotion-funding'
]);
const isolationAnomalies = ['dirty-read', 'non-repeatable-read', 'phantom-read'];
const isolationLevels = [
  { id: 'read-uncommitted', allowed: [true, true, true], example: 'B 改價後還沒提交，A 就可能讀到 120 元。' },
  { id: 'read-committed', allowed: [false, true, true], example: 'A 只讀到已提交的價格。在兩次查詢之間，若 B 提交改價，A 仍可能先看到 100 元、再看到 120 元。啟用 RCSI 時，每條 SQL 各自讀取一份快照。' },
  { id: 'repeatable-read', allowed: [false, false, true], example: 'A 讀過商品 X 後，B 要改 X 的價格須等 A 的交易結束。但 B 仍可能新增另一件符合條件的商品。' },
  { id: 'serializable', allowed: [false, false, false], example: 'A 查過低於 100 元的商品後，資料庫會保護查詢範圍。B 要插入一件 80 元商品，須等 A 的交易結束。' },
  { id: 'snapshot-isolation', allowed: [false, false, false], example: 'A 在同一筆交易先查總額、再查明細，兩次共用同一份快照。B 在中途新增並提交的訂單，兩次都看不到。' }
];
const isolationEntries = new Set(['isolation-level', ...isolationAnomalies, ...isolationLevels.map(level => level.id)]);
const isolationColumns = isolationAnomalies.map(id => terms.find(term => term.id === id));
const isolationRows = isolationLevels.map(level => ({ ...level, term: terms.find(term => term.id === level.id) }));
const sorted = [...terms].sort((a, b) => a.en.localeCompare(b.en, 'en'));
createApp({
  setup() {
    function saveEntry(changes) {
      history.replaceState({
        ...history.state,
        dictionary: { ...history.state?.dictionary, ...changes }
      }, '');
    }
    // Direct links start a fresh visit. Reloads keep the existing entry.
    if (!history.state?.dictionary) {
      const navigation = window.navigation;
      const previous = navigation?.currentEntry && navigation.entries()[navigation.currentEntry.index - 1];
      const siteRoot = new URL('.', location.href).href;
      saveEntry({ hasPrevious: previous?.url?.startsWith(siteRoot) ?? false });
    }
    const entry = history.state.dictionary;
    const hasPrevious = ref(entry.hasPrevious);
    const query = ref(entry.query ?? '');
    const category = ref(entry.category ?? '全部');
    const slug = ref(resolveEntryId(location.hash.slice(1)));
    const title = ref(null);
    const withdrawn = computed(() => withdrawnEntries.has(slug.value));
    const selected = computed(() => terms.find(term => term.id === slug.value));
    const domain = computed(() => domains.find(item =>
      selected.value?.domain === item.id || slug.value === '/topics/' + item.id
    ));
    const domainTerms = computed(() => sorted.filter(term => term.domain === domain.value?.id));
    const comparison = computed(() => {
      const group = selected.value?.comparison?.group;
      return group ? domainTerms.value.filter(term => term.comparison?.group === group) : [];
    });
    const detailTables = computed(() => [
      ...(selected.value?.exampleTables ?? []),
      ...comparisonTablesFor(selected.value?.id)
    ]);
    const questions = computed(() => domainTerms.value.filter(term => term.lookupQuestion));
    const linkedModels = computed(() => modelIndex.chapters.filter(chapter => chapter.term === selected.value?.id));
    const linkedGuides = computed(() => guides.filter(guide => selected.value
      ? guide.terms.includes(selected.value.id)
      : domainTerms.value.some(term => guide.terms.includes(term.id))));
    const modelCases = computed(() => domainTerms.value.filter(term => term.modelCase));
    const categories = computed(() => ['全部', ...new Set(domainTerms.value.map(term => term.category))]);
    const filtered = computed(() => {
      const text = query.value.trim().toLowerCase();
      return domainTerms.value.filter(term =>
        (category.value === '全部' || term.category === category.value) &&
        [term.en, term.zh, ...(term.aliases ?? []), term.lookupQuestion ?? '', term.category, term.definition, term.example, ...(term.practice ? [term.practice.principle, ...term.practice.steps, term.practice.verify, term.practice.tradeoff] : [])].some(value => value.toLowerCase().includes(text))
      );
    });
    function reset() {
      category.value = '全部';
      query.value = '';
    }
    function rememberPage() {
      saveEntry({ query: query.value, category: category.value, scrollY: window.scrollY });
    }
    function followLink(event) {
      if (event.target.closest('a[href]')) rememberPage();
    }
    function goBack() {
      rememberPage();
      history.back();
    }
    function readHash() {
      // A new native hash navigation has no state. Back/Forward restores its saved entry.
      if (!history.state?.dictionary) saveEntry({ hasPrevious: true });
      const current = history.state.dictionary;
      hasPrevious.value = current.hasPrevious;
      query.value = current.query ?? '';
      category.value = current.category ?? '全部';
      slug.value = resolveEntryId(location.hash.slice(1));
    }
    window.addEventListener('hashchange', readHash);
    document.addEventListener('click', followLink, true);
    onUnmounted(() => {
      window.removeEventListener('hashchange', readHash);
      document.removeEventListener('click', followLink, true);
    });
    watch(slug, (_, previous) => {
      const previousLink = document.getElementById(previous);
      const scrollY = history.state?.dictionary?.scrollY;
      const focusTarget = previousLink ?? title.value;
      focusTarget?.focus({ preventScroll: scrollY !== undefined || !previousLink });
      if (scrollY !== undefined || !previousLink) window.scrollTo(0, scrollY ?? 0);
    }, { flush: 'post' });
    watch([selected, domain], ([term, topic]) => {
      document.title = (term?.en ?? topic?.name ?? '主題索引') + ' · Software Dictionary';
    }, { immediate: true });
    const related = computed(() => relatedTerms(slug.value));
    return { goBack, hasPrevious, isolationEntries, isolationColumns, isolationRows, linkedModels, linkedGuides, modelCases, questions, comparison, detailTables, withdrawn, domains, plannedTopics, domain, related, query, category, categories, filtered, reset, selected, title };
  }
}).mount('#app');
