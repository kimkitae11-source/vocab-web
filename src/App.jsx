/**
 * 📚 단어장 웹앱 - App.jsx (v5 모바일 반응형)
 *
 * v5 변경사항:
 * 📱 모바일 반응형 추가!
 *    - 폰 (768px 이하): 카드 형태로 표시
 *    - 노트북 (768px 초과): 테이블 형태로 표시
 * 🎨 폰에 최적화된 카드 디자인
 * ✅ 자동 번역 방지 메타 태그
 *
 * 화면 크기 자동 감지 → 적절한 레이아웃 표시
 */

import { useState, useEffect } from 'react';
import { auth, db } from './firebase';
import { onAuthStateChanged, signOut } from 'firebase/auth';
import {
  collection, doc, setDoc, deleteDoc,
  onSnapshot, getDocs, writeBatch,
} from 'firebase/firestore';
import LoginScreen from './LoginScreen';

const C = {
  primary:      '#1565C0',
  primaryMid:   '#1E88E5',
  primaryLight: '#E3F0FC',
  bg:           '#EFF4FB',
  card:         '#FFFFFF',
  header:       '#1565C0',
  text:         '#0D1B3E',
  sub:          '#5C6D8C',
  muted:        '#A4B3CC',
  border:       '#DDE8F5',
  success:      '#00897B',
  successLight: '#E0F4F2',
  danger:       '#E53935',
  dangerLight:  '#FEECEC',
  shadow:       'rgba(13, 71, 161, 0.10)',
};

const DEFAULT_SR = { lv1: 7, lv2: 15, lv3: 30, lv4: 60 };
const LV_COLORS = ['#F97316', '#16A34A', '#2B5FEC', '#9333EA', '#DC2626'];
const LV_LABELS = ['신규', 'Lv.1', 'Lv.2', 'Lv.3', 'Lv.4+'];

const today0      = () => { const d = new Date(); d.setHours(0,0,0,0); return d; };
const plusDaysISO = n  => { const d = today0(); d.setDate(d.getDate()+n); return d.toISOString(); };
const isDue       = iso => {
  if (!iso) return true;
  const r = new Date(iso); r.setHours(0,0,0,0);
  return r.getTime() <= today0().getTime();
};
const fmtDate = iso => {
  const d = new Date(iso);
  return `${d.getFullYear()}.${String(d.getMonth()+1).padStart(2,'0')}.${String(d.getDate()).padStart(2,'0')}`;
};

// 화면 크기 감지 hook
function useIsMobile() {
  const [isMobile, setIsMobile] = useState(
    typeof window !== 'undefined' && window.innerWidth <= 768
  );
  useEffect(() => {
    const handler = () => setIsMobile(window.innerWidth <= 768);
    window.addEventListener('resize', handler);
    return () => window.removeEventListener('resize', handler);
  }, []);
  return isMobile;
}

const SEEDS = [
  {
    word: 'It depends on ~',
    meaning: '~에 달려있어요. 상황에 따라 다르다는 뜻으로 회화에서 매우 자주 쓰입니다.',
    example: 'It depends on the weather.',
    level: 0,
    nextReviewDate: today0().toISOString(),
  },
  {
    word: "I'm looking forward to ~",
    meaning: '~가 정말 기대돼요. to 뒤에는 동명사(-ing) 형태가 와야 합니다.',
    example: "I'm looking forward to seeing you.",
    level: 1,
    nextReviewDate: plusDaysISO(7),
  },
  {
    word: '가성비',
    meaning: '"가격 대비 성능"의 줄임말. 일상 대화에서 매우 자주 사용됩니다.',
    example: 'This smartwatch has great cost-effectiveness.',
    level: 0,
    nextReviewDate: today0().toISOString(),
  },
];

function VocabApp({ user }) {
  const [words, setWords] = useState([]);
  const [sr, setSr] = useState(DEFAULT_SR);
  const [loaded, setLoaded] = useState(false);
  const [filter, setFilter] = useState('all');
  const [editItem, setEditItem] = useState(null);
  const [inW, setInW] = useState('');
  const [inM, setInM] = useState('');
  const [inE, setInE] = useState('');

  const isMobile = useIsMobile();

  const uid = user.uid;
  const wordsCol = collection(db, 'users', uid, 'words');
  const settingsDoc = doc(db, 'users', uid, 'settings', 'reviewSpacing');

  useEffect(() => {
    let unsub = null;
    let firstLoad = true;

    (async () => {
      try {
        const snap = await getDocs(wordsCol);
        if (snap.empty) {
          const batch = writeBatch(db);
          SEEDS.forEach((seed, i) => {
            const id = 's' + (i + 1);
            const ref = doc(db, 'users', uid, 'words', id);
            batch.set(ref, seed);
          });
          await batch.commit();
        }
      } catch (err) { console.log('Seed error:', err); }

      unsub = onSnapshot(wordsCol, (snap) => {
        const list = [];
        snap.forEach(d => list.push({ id: d.id, ...d.data() }));
        setWords(list);
        if (firstLoad) {
          setLoaded(true);
          firstLoad = false;
        }
      });
    })();

    return () => { if (unsub) unsub(); };
  }, [uid]);

  useEffect(() => {
    const unsub = onSnapshot(settingsDoc, (snap) => {
      if (snap.exists()) setSr({ ...DEFAULT_SR, ...snap.data() });
    });
    return () => unsub();
  }, [uid]);

  const saveWord = async (wordObj) => {
    try {
      const id = wordObj.id || ('w' + Date.now());
      const ref = doc(db, 'users', uid, 'words', id);
      const { id: _, ...data } = { ...wordObj, id };
      await setDoc(ref, data);
    } catch (err) { alert('저장 실패: ' + err.message); }
  };

  const deleteWord = async (id) => {
    try { await deleteDoc(doc(db, 'users', uid, 'words', id)); }
    catch (err) { alert('삭제 실패: ' + err.message); }
  };

  const srDays = lv => [sr.lv1, sr.lv2, sr.lv3, sr.lv4][Math.min(lv - 1, 3)];

  const handleRemember = (card) => {
    const nLv = card.level + 1;
    saveWord({ ...card, level: nLv, nextReviewDate: plusDaysISO(srDays(nLv)) });
  };
  const handleForget = (card) => {
    saveWord({ ...card, level: 0, nextReviewDate: today0().toISOString() });
  };

  const handleLogout = async () => {
    if (window.confirm(`${user.email}\n로그아웃하시겠어요?`)) {
      try { await signOut(auth); } catch (err) { alert('로그아웃 실패'); }
    }
  };

  const openAdd = () => {
    setInW(''); setInM(''); setInE('');
    setEditItem('new');
  };
  const openEdit = (w) => {
    setInW(w.word); setInM(w.meaning); setInE(w.example || '');
    setEditItem(w);
  };
  const handleSave = async () => {
    if (!inW.trim() || !inM.trim()) {
      alert('단어와 의미는 필수입니다.');
      return;
    }
    if (editItem === 'new') {
      await saveWord({
        word: inW.trim(), meaning: inM.trim(), example: inE.trim(),
        level: 0, nextReviewDate: today0().toISOString(),
      });
    } else {
      await saveWord({
        ...editItem,
        word: inW.trim(), meaning: inM.trim(), example: inE.trim(),
      });
    }
    setEditItem(null);
  };
  const handleDelete = (id) => {
    if (window.confirm('이 단어를 삭제할까요?')) deleteWord(id);
  };

  const filtered = filter === 'due' ? words.filter(w => isDue(w.nextReviewDate)) : words;
  const sorted = [...filtered].sort((a, b) => {
    const ad = isDue(a.nextReviewDate), bd = isDue(b.nextReviewDate);
    if (ad !== bd) return ad ? -1 : 1;
    return a.level - b.level;
  });
  const dueCount = words.filter(w => isDue(w.nextReviewDate)).length;

  if (!loaded) return (
    <div style={s.center}>
      <div style={{ fontSize: 48 }}>☁️</div>
      <div style={{ marginTop: 12, color: C.sub }}>클라우드에서 단어장 불러오는 중...</div>
    </div>
  );

  return (
    <div style={s.root} translate="no" className="notranslate">

      <header style={isMobile ? s.headerMobile : s.header}>
        <div style={s.brand}>📚 단어장</div>
        <div style={s.headerRight}>
          {!isMobile && <span style={s.userEmail}>{user.email}</span>}
          <button style={s.logoutBtn} onClick={handleLogout}>
            {isMobile ? '🚪' : '🚪 로그아웃'}
          </button>
        </div>
      </header>

      <div style={isMobile ? s.toolbarMobile : s.toolbar}>
        <div style={s.tabs}>
          <button
            style={{ ...s.tab, ...(filter === 'due' ? s.tabActive : {}) }}
            onClick={() => setFilter('due')}
          >
            📊 오늘 ({dueCount})
          </button>
          <button
            style={{ ...s.tab, ...(filter === 'all' ? s.tabActive : {}) }}
            onClick={() => setFilter('all')}
          >
            📚 전체 ({words.length})
          </button>
        </div>
        <button style={isMobile ? s.addBtnMobile : s.addBtn} onClick={openAdd}>
          {isMobile ? '＋' : '＋ 단어 추가'}
        </button>
      </div>

      <main style={isMobile ? s.mainMobile : s.main}>
        {sorted.length === 0 ? (
          <div style={s.empty}>
            <div style={{ fontSize: 48, marginBottom: 12 }}>📖</div>
            <div style={{ fontSize: 18, fontWeight: 700, color: C.text }}>
              {filter === 'due' ? '오늘 복습할 단어가 없어요' : '단어가 없어요'}
            </div>
            <div style={{ marginTop: 8, color: C.sub }}>
              {filter === 'due' ? '내일 다시 확인해보세요!' : '＋ 버튼으로 첫 단어를 추가해보세요'}
            </div>
          </div>
        ) : isMobile ? (
          <div style={s.cardList}>
            {sorted.map(item => {
              const li = Math.min(item.level, LV_COLORS.length - 1);
              const due = isDue(item.nextReviewDate);
              return (
                <div key={item.id} style={s.mobileCard}>
                  <div style={s.mobileCardTop}>
                    <div style={s.mobileWord}>{item.word}</div>
                    <span style={{
                      ...s.lvChipMobile,
                      backgroundColor: LV_COLORS[li] + '20',
                      color: LV_COLORS[li],
                    }}>
                      {LV_LABELS[li]}
                    </span>
                  </div>

                  <div style={{
                    ...s.mobileDate,
                    color: due ? C.danger : C.sub,
                    fontWeight: due ? 700 : 500,
                  }}>
                    {due ? '📌 오늘 복습' : '📅 ' + fmtDate(item.nextReviewDate)}
                  </div>

                  {item.meaning && (
                    <div style={s.mobileSection}>
                      <div style={s.mobileLabel}>💡 의미</div>
                      <div style={s.mobileMeaning}>{item.meaning}</div>
                    </div>
                  )}

                  {item.example && (
                    <div style={s.mobileSection}>
                      <div style={s.mobileLabel}>🗣 예문</div>
                      <div style={s.mobileExample}>{item.example}</div>
                    </div>
                  )}

                  <div style={s.mobileBtnRow}>
                    <button style={s.mobileBtnO} onClick={() => handleRemember(item)}>
                      ✓ 외웠어요
                    </button>
                    <button style={s.mobileBtnX} onClick={() => handleForget(item)}>
                      ✗ 못 외웠어요
                    </button>
                  </div>
                  <div style={s.mobileBtnRow}>
                    <button style={s.mobileBtnEdit} onClick={() => openEdit(item)}>
                      ✏️ 수정
                    </button>
                    <button style={s.mobileBtnDel} onClick={() => handleDelete(item.id)}>
                      🗑 삭제
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <table style={s.table}>
            <thead>
              <tr style={s.thRow}>
                <th style={{ ...s.th, width: '17%' }}>단어</th>
                <th style={{ ...s.th, width: '36%' }}>의미</th>
                <th style={{ ...s.th, width: '27%' }}>예문</th>
                <th style={{ ...s.th, width: '70px', textAlign: 'center' }}>레벨</th>
                <th style={{ ...s.th, width: '85px', textAlign: 'center' }}>복습일</th>
                <th style={{ ...s.th, width: '80px', textAlign: 'center' }}>관리</th>
              </tr>
            </thead>
            <tbody>
              {sorted.map(item => {
                const li = Math.min(item.level, LV_COLORS.length - 1);
                const due = isDue(item.nextReviewDate);
                return (
                  <tr key={item.id} style={s.row}>
                    <td style={s.tdWord}>{item.word}</td>
                    <td style={s.tdMeaning}>{item.meaning}</td>
                    <td style={s.tdExample}>{item.example || '-'}</td>
                    <td style={s.tdCenter}>
                      <span style={{
                        ...s.lvChip,
                        backgroundColor: LV_COLORS[li] + '20',
                        color: LV_COLORS[li],
                      }}>
                        {LV_LABELS[li]}
                      </span>
                    </td>
                    <td style={{ ...s.tdCenter, fontSize: 12, color: due ? C.danger : C.sub }}>
                      {due ? '📌 오늘' : fmtDate(item.nextReviewDate)}
                    </td>
                    <td style={s.tdAction}>
                      <div style={s.btnStack}>
                        <button style={s.miniBtnO} onClick={() => handleRemember(item)} title="외웠어요">✓</button>
                        <button style={s.miniBtnX} onClick={() => handleForget(item)} title="못 외웠어요">✗</button>
                        <button style={s.miniBtnEdit} onClick={() => openEdit(item)}>수정</button>
                        <button style={s.miniBtnDel} onClick={() => handleDelete(item.id)}>삭제</button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </main>

      {editItem && (
        <div style={s.modalBg} onClick={() => setEditItem(null)}>
          <div style={isMobile ? s.modalMobile : s.modal} onClick={e => e.stopPropagation()}>
            <h2 style={s.modalTitle}>
              {editItem === 'new' ? '＋ 새 단어 추가' : '✏️ 단어 수정'}
            </h2>
            <div style={s.field}>
              <label style={s.label}>단어 / 표현 <span style={{ color: C.danger }}>*</span></label>
              <input
                style={s.input} value={inW} onChange={e => setInW(e.target.value)}
                placeholder="예: It depends on ~"
                autoFocus
              />
            </div>
            <div style={s.field}>
              <label style={s.label}>의미 <span style={{ color: C.danger }}>*</span></label>
              <textarea
                style={{ ...s.input, minHeight: 100, resize: 'vertical' }}
                value={inM} onChange={e => setInM(e.target.value)}
                placeholder="뜻 · 뉘앙스 · 암기 팁 등을 자유롭게..."
              />
            </div>
            <div style={s.field}>
              <label style={s.label}>예문 (선택)</label>
              <textarea
                style={{ ...s.input, minHeight: 80, resize: 'vertical' }}
                value={inE} onChange={e => setInE(e.target.value)}
                placeholder="예: It depends on the weather."
              />
            </div>
            <div style={s.modalBtns}>
              <button style={s.cancelBtn} onClick={() => setEditItem(null)}>취소</button>
              <button style={s.saveBtn} onClick={handleSave}>
                {editItem === 'new' ? '＋ 추가' : '✓ 수정'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default function App() {
  const [user, setUser] = useState(null);
  const [authChecking, setAuthChecking] = useState(true);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (u) => {
      setUser(u);
      setAuthChecking(false);
    });
    return () => unsub();
  }, []);

  if (authChecking) {
    return (
      <div style={s.center}>
        <div style={{ fontSize: 18, color: C.sub }}>잠시만요...</div>
      </div>
    );
  }
  if (!user) return <LoginScreen />;
  return <VocabApp user={user} />;
}

const s = {
  root: {
    minHeight: '100vh',
    backgroundColor: C.bg,
    fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
  },
  center: {
    minHeight: '100vh',
    display: 'flex', flexDirection: 'column',
    alignItems: 'center', justifyContent: 'center',
    backgroundColor: C.bg,
  },

  header: {
    backgroundColor: C.header,
    color: '#FFF',
    padding: '16px 32px',
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  headerMobile: {
    backgroundColor: C.header,
    color: '#FFF',
    padding: '14px 16px',
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  brand: { fontSize: 20, fontWeight: 800, letterSpacing: 0.5 },
  headerRight: { display: 'flex', alignItems: 'center', gap: 12 },
  userEmail: { fontSize: 13, opacity: 0.9 },
  logoutBtn: {
    backgroundColor: 'rgba(255,255,255,0.2)',
    color: '#FFF',
    border: '1px solid rgba(255,255,255,0.3)',
    padding: '8px 14px',
    borderRadius: 8,
    cursor: 'pointer',
    fontSize: 13,
    fontWeight: 600,
    fontFamily: 'inherit',
  },

  toolbar: {
    backgroundColor: C.card,
    padding: '12px 32px',
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderBottom: `1px solid ${C.border}`,
  },
  toolbarMobile: {
    backgroundColor: C.card,
    padding: '10px 14px',
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderBottom: `1px solid ${C.border}`,
    gap: 8,
  },
  tabs: { display: 'flex', gap: 6, flex: 1 },
  tab: {
    padding: '8px 14px',
    borderRadius: 8,
    border: `1.5px solid ${C.border}`,
    backgroundColor: 'transparent',
    color: C.sub,
    fontSize: 13,
    fontWeight: 600,
    cursor: 'pointer',
    fontFamily: 'inherit',
    whiteSpace: 'nowrap',
  },
  tabActive: {
    backgroundColor: C.primaryLight,
    borderColor: C.primary,
    color: C.primary,
    fontWeight: 800,
  },
  addBtn: {
    backgroundColor: C.primary,
    color: '#FFF',
    border: 'none',
    padding: '10px 20px',
    borderRadius: 10,
    cursor: 'pointer',
    fontSize: 14,
    fontWeight: 800,
    fontFamily: 'inherit',
  },
  addBtnMobile: {
    backgroundColor: C.primary,
    color: '#FFF',
    border: 'none',
    width: 44,
    height: 40,
    borderRadius: 10,
    cursor: 'pointer',
    fontSize: 20,
    fontWeight: 800,
    fontFamily: 'inherit',
    flexShrink: 0,
  },

  main: { padding: '24px 32px' },
  mainMobile: { padding: '12px 12px 24px' },
  empty: {
    backgroundColor: C.card, borderRadius: 16,
    padding: 40, textAlign: 'center',
  },

  // 모바일 카드
  cardList: {
    display: 'flex',
    flexDirection: 'column',
    gap: 10,
  },
  mobileCard: {
    backgroundColor: C.card,
    borderRadius: 14,
    padding: 16,
    boxShadow: `0 2px 8px ${C.shadow}`,
    borderLeft: `4px solid ${C.primary}`,
  },
  mobileCardTop: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    marginBottom: 8,
  },
  mobileWord: {
    fontSize: 17,
    fontWeight: 800,
    color: C.text,
    flex: 1,
    wordBreak: 'break-word',
  },
  lvChipMobile: {
    display: 'inline-block',
    padding: '4px 10px',
    borderRadius: 8,
    fontSize: 11,
    fontWeight: 800,
    flexShrink: 0,
  },
  mobileDate: {
    fontSize: 12,
    marginBottom: 12,
  },
  mobileSection: {
    marginBottom: 10,
  },
  mobileLabel: {
    fontSize: 11,
    fontWeight: 800,
    color: C.sub,
    letterSpacing: 0.5,
    textTransform: 'uppercase',
    marginBottom: 4,
  },
  mobileMeaning: {
    fontSize: 14,
    color: C.text,
    lineHeight: 1.5,
    whiteSpace: 'pre-wrap',
    wordBreak: 'break-word',
  },
  mobileExample: {
    fontSize: 13,
    color: C.muted,
    fontStyle: 'italic',
    lineHeight: 1.5,
    whiteSpace: 'pre-wrap',
    wordBreak: 'break-word',
  },
  mobileBtnRow: {
    display: 'flex',
    gap: 8,
    marginTop: 8,
  },
  mobileBtnO: {
    flex: 1,
    backgroundColor: C.successLight,
    color: C.success,
    border: `1.5px solid ${C.success}`,
    borderRadius: 10,
    padding: '10px',
    cursor: 'pointer',
    fontWeight: 800,
    fontSize: 14,
    fontFamily: 'inherit',
  },
  mobileBtnX: {
    flex: 1,
    backgroundColor: C.dangerLight,
    color: C.danger,
    border: `1.5px solid ${C.danger}`,
    borderRadius: 10,
    padding: '10px',
    cursor: 'pointer',
    fontWeight: 800,
    fontSize: 14,
    fontFamily: 'inherit',
  },
  mobileBtnEdit: {
    flex: 1,
    backgroundColor: C.primaryLight,
    color: C.primary,
    border: 'none',
    borderRadius: 10,
    padding: '8px',
    cursor: 'pointer',
    fontSize: 13,
    fontWeight: 700,
    fontFamily: 'inherit',
  },
  mobileBtnDel: {
    flex: 1,
    backgroundColor: C.dangerLight,
    color: C.danger,
    border: 'none',
    borderRadius: 10,
    padding: '8px',
    cursor: 'pointer',
    fontSize: 13,
    fontWeight: 700,
    fontFamily: 'inherit',
  },

  // 노트북 테이블 (기존)
  table: {
    width: '100%',
    backgroundColor: C.card,
    borderRadius: 12,
    overflow: 'hidden',
    borderCollapse: 'collapse',
    boxShadow: `0 1px 3px ${C.shadow}`,
    tableLayout: 'fixed',
  },
  thRow: { backgroundColor: C.bg },
  th: {
    padding: '12px 14px',
    textAlign: 'left',
    fontSize: 12,
    fontWeight: 800,
    color: C.sub,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    borderBottom: `1px solid ${C.border}`,
    whiteSpace: 'nowrap',
  },
  row: { borderBottom: `1px solid ${C.border}` },
  tdWord: {
    padding: '14px',
    fontSize: 14,
    fontWeight: 700,
    color: C.text,
    textAlign: 'left',
    verticalAlign: 'top',
    wordBreak: 'break-word',
  },
  tdMeaning: {
    padding: '14px',
    fontSize: 13,
    color: C.text,
    lineHeight: 1.6,
    textAlign: 'left',
    verticalAlign: 'top',
    whiteSpace: 'pre-wrap',
    wordBreak: 'break-word',
  },
  tdExample: {
    padding: '14px',
    fontSize: 12,
    color: C.muted,
    fontStyle: 'italic',
    lineHeight: 1.6,
    textAlign: 'left',
    verticalAlign: 'top',
    whiteSpace: 'pre-wrap',
    wordBreak: 'break-word',
  },
  tdCenter: {
    padding: '14px',
    textAlign: 'center',
    verticalAlign: 'top',
  },
  tdAction: {
    padding: '14px 8px',
    verticalAlign: 'middle',
    textAlign: 'center',
  },
  btnStack: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    gap: 4,
  },
  lvChip: {
    display: 'inline-block',
    padding: '3px 10px',
    borderRadius: 8,
    fontSize: 11,
    fontWeight: 800,
  },
  miniBtnO: {
    backgroundColor: C.successLight, color: C.success,
    border: `1px solid ${C.success}`, borderRadius: 6,
    padding: '4px 0', cursor: 'pointer',
    fontWeight: 800, fontSize: 12,
    fontFamily: 'inherit',
    width: 56,
  },
  miniBtnX: {
    backgroundColor: C.dangerLight, color: C.danger,
    border: `1px solid ${C.danger}`, borderRadius: 6,
    padding: '4px 0', cursor: 'pointer',
    fontWeight: 800, fontSize: 12,
    fontFamily: 'inherit',
    width: 56,
  },
  miniBtnEdit: {
    backgroundColor: C.primaryLight, color: C.primary,
    border: 'none', borderRadius: 6,
    padding: '4px 0', cursor: 'pointer',
    fontSize: 11, fontWeight: 700,
    fontFamily: 'inherit',
    width: 56,
  },
  miniBtnDel: {
    backgroundColor: C.dangerLight, color: C.danger,
    border: 'none', borderRadius: 6,
    padding: '4px 0', cursor: 'pointer',
    fontSize: 11, fontWeight: 700,
    fontFamily: 'inherit',
    width: 56,
  },

  // 모달
  modalBg: {
    position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
    backgroundColor: 'rgba(0,0,0,0.5)',
    display: 'flex', alignItems: 'center', justifyContent: 'center',
    zIndex: 100,
    padding: 16,
  },
  modal: {
    backgroundColor: C.card,
    borderRadius: 16,
    padding: 32,
    width: '90%',
    maxWidth: 540,
  },
  modalMobile: {
    backgroundColor: C.card,
    borderRadius: 16,
    padding: 20,
    width: '100%',
    maxWidth: 540,
    maxHeight: '90vh',
    overflowY: 'auto',
  },
  modalTitle: { fontSize: 22, fontWeight: 800, color: C.text, marginTop: 0, marginBottom: 20 },
  field: { marginBottom: 16 },
  label: {
    display: 'block', fontSize: 13, fontWeight: 700,
    color: C.text, marginBottom: 8,
  },
  input: {
    width: '100%', padding: '12px 14px',
    fontSize: 14, color: C.text,
    backgroundColor: C.bg,
    border: `1.5px solid ${C.border}`,
    borderRadius: 10, outline: 'none',
    boxSizing: 'border-box',
    fontFamily: 'inherit',
  },
  modalBtns: {
    display: 'flex', gap: 12, marginTop: 20,
  },
  cancelBtn: {
    flex: 1, padding: '12px',
    border: `1.5px solid ${C.border}`,
    backgroundColor: 'transparent', color: C.sub,
    borderRadius: 10, fontSize: 14, fontWeight: 600,
    cursor: 'pointer', fontFamily: 'inherit',
  },
  saveBtn: {
    flex: 2, padding: '12px',
    border: 'none',
    backgroundColor: C.primary, color: '#FFF',
    borderRadius: 10, fontSize: 14, fontWeight: 800,
    cursor: 'pointer', fontFamily: 'inherit',
  },
};
