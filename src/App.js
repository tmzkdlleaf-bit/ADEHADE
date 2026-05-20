import React, { useState, useEffect, useRef, useCallback } from 'react';

/* ─── helpers ─── */
function today() {
  return new Date().toISOString().slice(0, 10);
}
function dateStatus(d) {
  if (!d) return null;
  const t = today();
  if (d < t) return 'past';
  if (d === t) return 'today';
  return (new Date(d) - new Date(t)) / 86400000 <= 3 ? 'soon' : 'ok';
}
function fmtDate(d) {
  if (!d) return '';
  const [, m, day] = d.split('-');
  return `${m}/${day}`;
}
function hexToRgb(hex) {
  const r = parseInt(hex.slice(1, 3), 16),
    g = parseInt(hex.slice(3, 5), 16),
    b = parseInt(hex.slice(5, 7), 16);
  return `${r},${g},${b}`;
}
function lighten(hex, amt = 0.88) {
  const r = parseInt(hex.slice(1, 3), 16),
    g = parseInt(hex.slice(3, 5), 16),
    b = parseInt(hex.slice(5, 7), 16);
  const lr = Math.round(r + (255 - r) * amt),
    lg = Math.round(g + (255 - g) * amt),
    lb = Math.round(b + (255 - b) * amt);
  return `#${lr.toString(16).padStart(2, '0')}${lg
    .toString(16)
    .padStart(2, '0')}${lb.toString(16).padStart(2, '0')}`;
}

/* ─── constants ─── */
const PRESET_COLORS = [
  '#2D7DD2',
  '#7B5EA7',
  '#14A67A',
  '#E05C2A',
  '#C0392B',
  '#E67E22',
  '#16A085',
  '#8E44AD',
  '#2C3E50',
  '#D35400',
  '#27AE60',
  '#C0392B',
  '#1ABC9C',
  '#F39C12',
  '#3498DB',
];

const DEFAULT_CATS = {
  work: { label: '업무', color: '#2D7DD2' },
  personal: { label: '개인', color: '#7B5EA7' },
  idea: { label: '아이디어', color: '#14A67A' },
  health: { label: '건강', color: '#E05C2A' },
};

const IMPS = {
  high: { label: '긴급', color: '#C0392B', bg: '#FDECEA', icon: '🔴' },
  mid: { label: '중요', color: '#B7770D', bg: '#FEF3DB', icon: '🟡' },
  low: { label: '보통', color: '#1E7E34', bg: '#E6F4EA', icon: '🟢' },
};

const DATE_META = {
  past: { bg: '#FDECEA', color: '#C0392B', icon: '⚠️', label: '기한 초과' },
  today: { bg: '#E8F2FC', color: '#2D7DD2', icon: '📅', label: '오늘 마감' },
  soon: { bg: '#FEF3DB', color: '#B7770D', icon: '⏰', label: '곧 마감' },
  ok: { bg: '#F0F1F5', color: '#8B8FA8', icon: '📆', label: null },
};

const SAMPLE = [
  {
    id: 1,
    title: '클라이언트 제안서 작성',
    body: '다음 주 미팅 전까지 완성. 디자인 파트 먼저 시작.',
    cat: 'work',
    imp: 'high',
    date: '2026-05-21',
    done: false,
    tags: ['미팅', '디자인'],
    notify: true,
    order: 0,
  },
  {
    id: 2,
    title: '주치의 예약',
    body: '혈압 체크 겸 3개월 정기검진. 오전 10시 이후 가능.',
    cat: 'health',
    imp: 'mid',
    date: '2026-05-28',
    done: false,
    tags: ['건강관리'],
    notify: false,
    order: 1,
  },
  {
    id: 3,
    title: '독서 모임 아이디어',
    body: '다음 달 주제: 원자 습관. 멤버들에게 미리 알림 보내기.',
    cat: 'idea',
    imp: 'low',
    date: '',
    done: false,
    tags: ['독서', '모임'],
    notify: false,
    order: 2,
  },
  {
    id: 4,
    title: '장 보기',
    body: '우유, 달걀, 양파, 파스타면, 올리브오일',
    cat: 'personal',
    imp: 'low',
    date: '2026-05-19',
    done: true,
    tags: [],
    notify: false,
    order: 3,
  },
  {
    id: 5,
    title: '분기 리포트 검토',
    body: 'CFO에게 보내기 전 숫자 재확인. 특히 3분기 비교 섹션.',
    cat: 'work',
    imp: 'high',
    date: '2026-05-22',
    done: false,
    tags: ['보고서', 'CFO'],
    notify: true,
    order: 4,
  },
];

/* ─── shared styles ─── */
const FONT = "'Noto Sans KR', sans-serif";
const lbl = {
  fontSize: 12,
  fontWeight: 600,
  color: '#6B7280',
  marginBottom: 4,
  display: 'block',
  fontFamily: FONT,
};
const inp = {
  width: '100%',
  border: '1.5px solid #E5E7EB',
  borderRadius: 10,
  padding: '9px 12px',
  fontSize: 14,
  color: '#1A1D2E',
  background: '#F9FAFB',
  fontFamily: FONT,
  outline: 'none',
  boxSizing: 'border-box',
};
const btnBase = {
  padding: '9px 20px',
  borderRadius: 10,
  border: 'none',
  cursor: 'pointer',
  fontSize: 13,
  fontWeight: 600,
  fontFamily: FONT,
};

/* ══════════════════════════════════════════════
   TOAST NOTIFICATIONS
══════════════════════════════════════════════ */
function ToastContainer({ toasts, onRemove }) {
  return (
    <div
      style={{
        position: 'fixed',
        top: 20,
        right: 20,
        zIndex: 9999,
        display: 'flex',
        flexDirection: 'column',
        gap: 8,
      }}
    >
      {toasts.map((t) => (
        <div
          key={t.id}
          style={{
            background:
              t.type === 'success'
                ? '#1A1D2E'
                : t.type === 'warn'
                ? '#FEF3DB'
                : '#FDECEA',
            color:
              t.type === 'success'
                ? '#fff'
                : t.type === 'warn'
                ? '#B7770D'
                : '#C0392B',
            padding: '10px 16px',
            borderRadius: 12,
            fontSize: 13,
            fontWeight: 600,
            fontFamily: FONT,
            display: 'flex',
            alignItems: 'center',
            gap: 8,
            cursor: 'pointer',
            boxShadow: '0 4px 20px rgba(0,0,0,0.15)',
            minWidth: 220,
            animation: 'slideIn 0.25s ease',
          }}
          onClick={() => onRemove(t.id)}
        >
          <span>{t.icon}</span>
          <span style={{ flex: 1 }}>{t.msg}</span>
          <span style={{ opacity: 0.5, fontSize: 11 }}>✕</span>
        </div>
      ))}
      <style>{`@keyframes slideIn{from{opacity:0;transform:translateX(20px)}to{opacity:1;transform:translateX(0)}}`}</style>
    </div>
  );
}

/* ══════════════════════════════════════════════
   TAG PILL
══════════════════════════════════════════════ */
function TagPill({ tag, onRemove, color }) {
  const bg = lighten(color || '#6B7280', 0.85);
  return (
    <span
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: 4,
        background: bg,
        color: color || '#6B7280',
        fontSize: 11,
        fontWeight: 600,
        padding: '2px 8px',
        borderRadius: 20,
      }}
    >
      #{tag}
      {onRemove && (
        <button
          onClick={onRemove}
          style={{
            background: 'none',
            border: 'none',
            cursor: 'pointer',
            color: 'inherit',
            padding: 0,
            fontSize: 12,
            lineHeight: 1,
          }}
        >
          ×
        </button>
      )}
    </span>
  );
}

/* ══════════════════════════════════════════════
   NOTE CARD (draggable)
══════════════════════════════════════════════ */
function NoteCard({
  note,
  cats,
  onDone,
  onEdit,
  onDelete,
  onDragStart,
  onDragOver,
  onDrop,
  isDragging,
  isDragOver,
}) {
  const imp = IMPS[note.imp];
  const cat = cats[note.cat] || { label: note.cat, color: '#8B8FA8' };
  const ds = dateStatus(note.date);
  const dm = ds ? DATE_META[ds] : null;
  const dateLabel = ds === 'ok' ? fmtDate(note.date) : dm?.label;

  return (
    <div
      draggable
      onDragStart={onDragStart}
      onDragOver={(e) => {
        e.preventDefault();
        onDragOver();
      }}
      onDrop={onDrop}
      onClick={() => onEdit(note.id)}
      style={{
        background: isDragOver ? lighten(cat.color, 0.9) : '#fff',
        border: `1.5px solid ${
          isDragOver
            ? cat.color
            : ds === 'past' && !note.done
            ? '#FBBAB5'
            : '#E5E7EB'
        }`,
        borderLeft: `4px solid ${note.done ? '#D1D5DB' : cat.color}`,
        borderRadius: 16,
        padding: '14px 16px',
        cursor: 'pointer',
        opacity: note.done ? 0.55 : isDragging ? 0.4 : 1,
        transform: isDragOver ? 'scale(1.01)' : 'scale(1)',
        transition:
          'box-shadow 0.15s, transform 0.15s, border-color 0.15s, background 0.15s',
        userSelect: 'none',
      }}
      onMouseEnter={(e) => {
        if (!isDragging)
          e.currentTarget.style.boxShadow = '0 4px 16px rgba(0,0,0,0.08)';
      }}
      onMouseLeave={(e) => {
        e.currentTarget.style.boxShadow = 'none';
      }}
    >
      {/* drag handle */}
      <div
        style={{
          color: '#D1D5DB',
          fontSize: 12,
          marginBottom: 6,
          cursor: 'grab',
          letterSpacing: 2,
        }}
      >
        ⠿⠿⠿
      </div>

      {/* title row */}
      <div
        style={{
          display: 'flex',
          alignItems: 'flex-start',
          gap: 8,
          marginBottom: 6,
        }}
      >
        <span
          style={{
            flex: 1,
            fontSize: 15,
            fontWeight: 600,
            color: note.done ? '#9CA3AF' : '#1A1D2E',
            textDecoration: note.done ? 'line-through' : 'none',
            lineHeight: 1.4,
            fontFamily: FONT,
          }}
        >
          {note.notify && !note.done && (
            <span style={{ marginRight: 4 }}>🔔</span>
          )}
          {note.title}
        </span>
        <span
          style={{
            background: imp.bg,
            color: imp.color,
            fontSize: 11,
            fontWeight: 600,
            padding: '3px 9px',
            borderRadius: 20,
            whiteSpace: 'nowrap',
            flexShrink: 0,
          }}
        >
          {imp.icon} {imp.label}
        </span>
      </div>

      {/* body */}
      {note.body && (
        <p
          style={{
            fontSize: 13,
            color: '#6B7280',
            lineHeight: 1.65,
            margin: '0 0 8px',
            display: '-webkit-box',
            WebkitLineClamp: 2,
            WebkitBoxOrient: 'vertical',
            overflow: 'hidden',
            fontFamily: FONT,
          }}
        >
          {note.body}
        </p>
      )}

      {/* tags */}
      {note.tags?.length > 0 && (
        <div
          style={{ display: 'flex', flexWrap: 'wrap', gap: 4, marginBottom: 8 }}
        >
          {note.tags.map((t) => (
            <TagPill key={t} tag={t} color={cat.color} />
          ))}
        </div>
      )}

      {/* meta */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 6,
          flexWrap: 'wrap',
        }}
      >
        <span
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 4,
            background: lighten(cat.color, 0.88),
            color: cat.color,
            fontSize: 11,
            fontWeight: 600,
            padding: '3px 9px',
            borderRadius: 20,
          }}
        >
          {cat.label}
        </span>
        {dm && dateLabel && (
          <span
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 4,
              background: dm.bg,
              color: dm.color,
              fontSize: 11,
              fontWeight: 600,
              padding: '3px 9px',
              borderRadius: 20,
            }}
          >
            {dm.icon} {dateLabel}
          </span>
        )}
        <div style={{ marginLeft: 'auto', display: 'flex', gap: 4 }}>
          <Btn
            title={note.done ? '미완료' : '완료'}
            onClick={(e) => {
              e.stopPropagation();
              onDone(note.id);
            }}
            bg={note.done ? '#E6F4EA' : '#F3F4F6'}
            color={note.done ? '#1E7E34' : '#6B7280'}
          >
            {note.done ? '↩' : '✓'}
          </Btn>
          <Btn
            title="삭제"
            onClick={(e) => {
              e.stopPropagation();
              onDelete(note.id);
            }}
            bg="#F3F4F6"
            color="#6B7280"
            hoverBg="#FDECEA"
            hoverColor="#C0392B"
          >
            ✕
          </Btn>
        </div>
      </div>
    </div>
  );
}

function Btn({ children, title, onClick, bg, color, hoverBg, hoverColor }) {
  const [hov, setHov] = useState(false);
  return (
    <button
      title={title}
      onClick={onClick}
      onMouseEnter={() => setHov(true)}
      onMouseLeave={() => setHov(false)}
      style={{
        background: hov && hoverBg ? hoverBg : bg,
        color: hov && hoverColor ? hoverColor : color,
        border: 'none',
        borderRadius: 8,
        padding: '4px 8px',
        cursor: 'pointer',
        fontSize: 14,
        transition: 'background 0.15s, color 0.15s',
      }}
    >
      {children}
    </button>
  );
}

/* ══════════════════════════════════════════════
   CATEGORY EDITOR MODAL
══════════════════════════════════════════════ */
function CatEditorModal({ cats, onSave, onClose }) {
  const [localCats, setLocalCats] = useState(JSON.parse(JSON.stringify(cats)));
  const [newLabel, setNewLabel] = useState('');
  const [newColor, setNewColor] = useState('#2D7DD2');
  const [pickingFor, setPickingFor] = useState(null);

  const addCat = () => {
    if (!newLabel.trim()) return;
    const key =
      newLabel.trim().toLowerCase().replace(/\s+/g, '_') + '_' + Date.now();
    setLocalCats((c) => ({
      ...c,
      [key]: { label: newLabel.trim(), color: newColor },
    }));
    setNewLabel('');
    setNewColor('#2D7DD2');
  };

  return (
    <div
      onClick={onClose}
      style={{
        position: 'fixed',
        inset: 0,
        background: 'rgba(0,0,0,0.45)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 300,
        padding: 16,
      }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          background: '#fff',
          borderRadius: 20,
          padding: 24,
          width: '100%',
          maxWidth: 400,
          boxShadow: '0 20px 60px rgba(0,0,0,0.2)',
          display: 'flex',
          flexDirection: 'column',
          gap: 16,
          maxHeight: '80vh',
          overflow: 'auto',
        }}
      >
        <div
          style={{
            fontSize: 17,
            fontWeight: 700,
            color: '#1A1D2E',
            fontFamily: FONT,
          }}
        >
          🎨 카테고리 편집
        </div>

        {Object.entries(localCats).map(([k, v]) => (
          <div
            key={k}
            style={{ display: 'flex', alignItems: 'center', gap: 8 }}
          >
            <div style={{ position: 'relative' }}>
              <div
                onClick={() => setPickingFor(pickingFor === k ? null : k)}
                style={{
                  width: 28,
                  height: 28,
                  borderRadius: 8,
                  background: v.color,
                  cursor: 'pointer',
                  border: '2px solid #E5E7EB',
                }}
              />
              {pickingFor === k && (
                <div
                  style={{
                    position: 'absolute',
                    top: 34,
                    left: 0,
                    background: '#fff',
                    border: '1px solid #E5E7EB',
                    borderRadius: 12,
                    padding: 10,
                    zIndex: 10,
                    display: 'grid',
                    gridTemplateColumns: 'repeat(5,1fr)',
                    gap: 6,
                    boxShadow: '0 8px 24px rgba(0,0,0,0.12)',
                  }}
                >
                  {PRESET_COLORS.map((c) => (
                    <div
                      key={c}
                      onClick={() => {
                        setLocalCats((cs) => ({
                          ...cs,
                          [k]: { ...cs[k], color: c },
                        }));
                        setPickingFor(null);
                      }}
                      style={{
                        width: 22,
                        height: 22,
                        borderRadius: 6,
                        background: c,
                        cursor: 'pointer',
                        border:
                          v.color === c
                            ? '2px solid #1A1D2E'
                            : '2px solid transparent',
                      }}
                    />
                  ))}
                  <input
                    type="color"
                    value={v.color}
                    onChange={(e) =>
                      setLocalCats((cs) => ({
                        ...cs,
                        [k]: { ...cs[k], color: e.target.value },
                      }))
                    }
                    style={{
                      width: 22,
                      height: 22,
                      border: 'none',
                      borderRadius: 6,
                      cursor: 'pointer',
                      padding: 0,
                    }}
                    title="직접 선택"
                  />
                </div>
              )}
            </div>
            <input
              value={v.label}
              onChange={(e) =>
                setLocalCats((cs) => ({
                  ...cs,
                  [k]: { ...cs[k], label: e.target.value },
                }))
              }
              style={{ ...inp, flex: 1, padding: '6px 10px', fontSize: 13 }}
            />
            <button
              onClick={() =>
                setLocalCats((cs) => {
                  const n = { ...cs };
                  delete n[k];
                  return n;
                })
              }
              style={{
                background: '#FDECEA',
                border: 'none',
                borderRadius: 8,
                padding: '6px 10px',
                cursor: 'pointer',
                color: '#C0392B',
                fontSize: 13,
              }}
            >
              ✕
            </button>
          </div>
        ))}

        <div style={{ borderTop: '1px solid #E5E7EB', paddingTop: 12 }}>
          <div
            style={{
              fontSize: 12,
              fontWeight: 600,
              color: '#6B7280',
              marginBottom: 8,
              fontFamily: FONT,
            }}
          >
            새 카테고리 추가
          </div>
          <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
            <div style={{ position: 'relative' }}>
              <div
                onClick={() =>
                  setPickingFor(pickingFor === 'new' ? null : 'new')
                }
                style={{
                  width: 28,
                  height: 28,
                  borderRadius: 8,
                  background: newColor,
                  cursor: 'pointer',
                  border: '2px solid #E5E7EB',
                }}
              />
              {pickingFor === 'new' && (
                <div
                  style={{
                    position: 'absolute',
                    top: 34,
                    left: 0,
                    background: '#fff',
                    border: '1px solid #E5E7EB',
                    borderRadius: 12,
                    padding: 10,
                    zIndex: 10,
                    display: 'grid',
                    gridTemplateColumns: 'repeat(5,1fr)',
                    gap: 6,
                    boxShadow: '0 8px 24px rgba(0,0,0,0.12)',
                  }}
                >
                  {PRESET_COLORS.map((c) => (
                    <div
                      key={c}
                      onClick={() => {
                        setNewColor(c);
                        setPickingFor(null);
                      }}
                      style={{
                        width: 22,
                        height: 22,
                        borderRadius: 6,
                        background: c,
                        cursor: 'pointer',
                        border:
                          newColor === c
                            ? '2px solid #1A1D2E'
                            : '2px solid transparent',
                      }}
                    />
                  ))}
                  <input
                    type="color"
                    value={newColor}
                    onChange={(e) => setNewColor(e.target.value)}
                    style={{
                      width: 22,
                      height: 22,
                      border: 'none',
                      borderRadius: 6,
                      cursor: 'pointer',
                      padding: 0,
                    }}
                  />
                </div>
              )}
            </div>
            <input
              value={newLabel}
              onChange={(e) => setNewLabel(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && addCat()}
              placeholder="카테고리 이름"
              style={{ ...inp, flex: 1, padding: '6px 10px', fontSize: 13 }}
            />
            <button
              onClick={addCat}
              style={{
                ...btnBase,
                background: '#1A1D2E',
                color: '#fff',
                padding: '6px 14px',
              }}
            >
              추가
            </button>
          </div>
        </div>

        <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
          <button
            onClick={onClose}
            style={{ ...btnBase, background: '#F3F4F6', color: '#374151' }}
          >
            취소
          </button>
          <button
            onClick={() => onSave(localCats)}
            style={{ ...btnBase, background: '#1A1D2E', color: '#fff' }}
          >
            저장
          </button>
        </div>
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════
   NOTE MODAL
══════════════════════════════════════════════ */
function NoteModal({ note, cats, allTags, onSave, onClose }) {
  const [title, setTitle] = useState(note?.title || '');
  const [body, setBody] = useState(note?.body || '');
  const [cat, setCat] = useState(note?.cat || Object.keys(cats)[0] || 'work');
  const [imp, setImp] = useState(note?.imp || 'mid');
  const [date, setDate] = useState(note?.date || today());
  const [tags, setTags] = useState(note?.tags || []);
  const [tagInput, setTagInput] = useState('');
  const [notify, setNotify] = useState(note?.notify || false);
  const [notifyMin, setNotifyMin] = useState(note?.notifyMin || 30);
  const titleRef = useRef();

  useEffect(() => {
    titleRef.current?.focus();
  }, []);

  const addTag = (t) => {
    const clean = t.trim().replace(/^#+/, '');
    if (clean && !tags.includes(clean)) setTags((ts) => [...ts, clean]);
    setTagInput('');
  };

  const handleSave = () => {
    if (!title.trim()) return;
    onSave({
      title: title.trim(),
      body,
      cat,
      imp,
      date,
      tags,
      notify,
      notifyMin,
    });
  };

  const curCat = cats[cat] || { color: '#8B8FA8' };
  const suggestTags = allTags.filter(
    (t) =>
      t.toLowerCase().includes(tagInput.toLowerCase()) &&
      !tags.includes(t) &&
      tagInput
  );

  return (
    <div
      onClick={onClose}
      style={{
        position: 'fixed',
        inset: 0,
        background: 'rgba(0,0,0,0.45)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 200,
        padding: 16,
      }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          background: '#fff',
          borderRadius: 20,
          padding: 24,
          width: '100%',
          maxWidth: 460,
          boxShadow: '0 20px 60px rgba(0,0,0,0.2)',
          display: 'flex',
          flexDirection: 'column',
          gap: 14,
          maxHeight: '90vh',
          overflowY: 'auto',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <div
            style={{
              width: 6,
              height: 24,
              borderRadius: 3,
              background: curCat.color,
            }}
          />
          <div
            style={{
              fontSize: 17,
              fontWeight: 700,
              color: '#1A1D2E',
              fontFamily: FONT,
            }}
          >
            {note ? '✏️ 노트 수정' : '✨ 새 노트'}
          </div>
        </div>

        {/* title */}
        <div>
          <label style={lbl}>제목</label>
          <input
            ref={titleRef}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleSave()}
            placeholder="무엇을 기억해야 하나요?"
            style={inp}
          />
        </div>

        {/* body */}
        <div>
          <label style={lbl}>내용 (선택)</label>
          <textarea
            value={body}
            onChange={(e) => setBody(e.target.value)}
            placeholder="자유롭게 작성하세요..."
            rows={3}
            style={{ ...inp, resize: 'vertical' }}
          />
        </div>

        {/* cat + date */}
        <div
          style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}
        >
          <div>
            <label style={lbl}>카테고리</label>
            <select
              value={cat}
              onChange={(e) => setCat(e.target.value)}
              style={inp}
            >
              {Object.entries(cats).map(([k, v]) => (
                <option key={k} value={k}>
                  {v.label}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label style={lbl}>마감일</label>
            <input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              style={inp}
            />
          </div>
        </div>

        {/* importance */}
        <div>
          <label style={lbl}>중요도</label>
          <div style={{ display: 'flex', gap: 8 }}>
            {Object.entries(IMPS).map(([k, v]) => (
              <button
                key={k}
                onClick={() => setImp(k)}
                style={{
                  flex: 1,
                  padding: '8px 4px',
                  borderRadius: 10,
                  border: `1.5px solid ${imp === k ? v.color : '#E5E7EB'}`,
                  background: imp === k ? v.bg : '#F9FAFB',
                  color: imp === k ? v.color : '#6B7280',
                  fontSize: 12,
                  fontWeight: 600,
                  cursor: 'pointer',
                  fontFamily: FONT,
                  transition: 'all 0.15s',
                }}
              >
                {v.icon}
                <br />
                {v.label}
              </button>
            ))}
          </div>
        </div>

        {/* tags */}
        <div>
          <label style={lbl}>태그</label>
          <div
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              gap: 4,
              marginBottom: 6,
            }}
          >
            {tags.map((t) => (
              <TagPill
                key={t}
                tag={t}
                color={curCat.color}
                onRemove={() => setTags((ts) => ts.filter((x) => x !== t))}
              />
            ))}
          </div>
          <div style={{ position: 'relative' }}>
            <input
              value={tagInput}
              onChange={(e) => setTagInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ',') {
                  e.preventDefault();
                  addTag(tagInput);
                }
              }}
              placeholder="태그 입력 후 Enter (예: #업무)"
              style={{ ...inp, fontSize: 13 }}
            />
            {suggestTags.length > 0 && (
              <div
                style={{
                  position: 'absolute',
                  top: '100%',
                  left: 0,
                  right: 0,
                  background: '#fff',
                  border: '1px solid #E5E7EB',
                  borderRadius: 10,
                  zIndex: 10,
                  boxShadow: '0 4px 12px rgba(0,0,0,0.1)',
                  overflow: 'hidden',
                }}
              >
                {suggestTags.slice(0, 5).map((t) => (
                  <div
                    key={t}
                    onClick={() => addTag(t)}
                    style={{
                      padding: '8px 12px',
                      cursor: 'pointer',
                      fontSize: 13,
                      color: '#374151',
                      fontFamily: FONT,
                      display: 'flex',
                      alignItems: 'center',
                      gap: 6,
                    }}
                    onMouseEnter={(e) =>
                      (e.currentTarget.style.background = '#F9FAFB')
                    }
                    onMouseLeave={(e) =>
                      (e.currentTarget.style.background = '#fff')
                    }
                  >
                    <span style={{ color: curCat.color }}>#{t}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
          <div
            style={{
              fontSize: 11,
              color: '#9CA3AF',
              marginTop: 4,
              fontFamily: FONT,
            }}
          >
            Enter 또는 쉼표로 추가
          </div>
        </div>

        {/* notification */}
        <div
          style={{
            background: '#F9FAFB',
            borderRadius: 12,
            padding: 12,
            border: '1px solid #E5E7EB',
          }}
        >
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 10,
              marginBottom: notify ? 10 : 0,
            }}
          >
            <div
              onClick={() => setNotify((n) => !n)}
              style={{
                width: 40,
                height: 22,
                borderRadius: 11,
                background: notify ? '#1A1D2E' : '#D1D5DB',
                cursor: 'pointer',
                position: 'relative',
                transition: 'background 0.2s',
                flexShrink: 0,
              }}
            >
              <div
                style={{
                  position: 'absolute',
                  top: 3,
                  left: notify ? 21 : 3,
                  width: 16,
                  height: 16,
                  borderRadius: 8,
                  background: '#fff',
                  transition: 'left 0.2s',
                }}
              />
            </div>
            <div>
              <div
                style={{
                  fontSize: 13,
                  fontWeight: 600,
                  color: '#1A1D2E',
                  fontFamily: FONT,
                }}
              >
                🔔 알림
              </div>
              <div style={{ fontSize: 11, color: '#9CA3AF', fontFamily: FONT }}>
                마감일 알림을 설정합니다
              </div>
            </div>
          </div>
          {notify && (
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <label
                style={{
                  fontSize: 12,
                  color: '#6B7280',
                  fontFamily: FONT,
                  whiteSpace: 'nowrap',
                }}
              >
                마감
              </label>
              <select
                value={notifyMin}
                onChange={(e) => setNotifyMin(Number(e.target.value))}
                style={{ ...inp, fontSize: 12, padding: '6px 10px' }}
              >
                <option value={10}>10분 전</option>
                <option value={30}>30분 전</option>
                <option value={60}>1시간 전</option>
                <option value={1440}>하루 전</option>
              </select>
              <label
                style={{
                  fontSize: 12,
                  color: '#6B7280',
                  fontFamily: FONT,
                  whiteSpace: 'nowrap',
                }}
              >
                알림
              </label>
            </div>
          )}
        </div>

        {/* actions */}
        <div
          style={{
            display: 'flex',
            gap: 8,
            justifyContent: 'flex-end',
            marginTop: 4,
          }}
        >
          <button
            onClick={onClose}
            style={{ ...btnBase, background: '#F3F4F6', color: '#374151' }}
          >
            취소
          </button>
          <button
            onClick={handleSave}
            style={{ ...btnBase, background: '#1A1D2E', color: '#fff' }}
          >
            {note ? '저장' : '추가하기'}
          </button>
        </div>
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════
   SIDEBAR ITEM
══════════════════════════════════════════════ */
function SideItem({ active, onClick, color, label, count, extra }) {
  const [hov, setHov] = useState(false);
  return (
    <button
      onClick={onClick}
      onMouseEnter={() => setHov(true)}
      onMouseLeave={() => setHov(false)}
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: 8,
        width: '100%',
        textAlign: 'left',
        border: 'none',
        cursor: 'pointer',
        padding: '7px 10px',
        borderRadius: 10,
        marginBottom: 2,
        background: active
          ? 'rgba(255,255,255,0.12)'
          : hov
          ? 'rgba(255,255,255,0.06)'
          : 'transparent',
        color: active ? '#fff' : '#9CA3AF',
        fontSize: 13,
        fontWeight: active ? 600 : 400,
        fontFamily: FONT,
        transition: 'all 0.15s',
      }}
    >
      <span
        style={{
          width: 8,
          height: 8,
          borderRadius: '50%',
          background: color,
          flexShrink: 0,
        }}
      />
      <span style={{ flex: 1 }}>{label}</span>
      {extra}
      <span
        style={{
          fontSize: 11,
          background: 'rgba(255,255,255,0.1)',
          color: '#9CA3AF',
          padding: '1px 7px',
          borderRadius: 20,
          minWidth: 20,
          textAlign: 'center',
        }}
      >
        {count}
      </span>
    </button>
  );
}

/* ══════════════════════════════════════════════
   MAIN APP
══════════════════════════════════════════════ */
export default function FocusNote() {
  const [notes, setNotes] = useState(SAMPLE);
  const [nextId, setNextId] = useState(10);
  const [cats, setCats] = useState(DEFAULT_CATS);
  const [modal, setModal] = useState(null);
  const [catEditorOpen, setCatEditorOpen] = useState(false);
  const [curCat, setCurCat] = useState('all');
  const [curImp, setCurImp] = useState(null);
  const [curDue, setCurDue] = useState(null);
  const [curTag, setCurTag] = useState(null);
  const [search, setSearch] = useState('');
  const [sideOpen, setSideOpen] = useState(true);
  const [toasts, setToasts] = useState([]);
  const [dragId, setDragId] = useState(null);
  const [dragOverId, setDragOverId] = useState(null);

  /* toasts */
  const addToast = useCallback((msg, type = 'success', icon = '✓') => {
    const id = Date.now();
    setToasts((ts) => [...ts, { id, msg, type, icon }]);
    setTimeout(() => setToasts((ts) => ts.filter((t) => t.id !== id)), 3500);
  }, []);

  /* notification check */
  useEffect(() => {
    const check = setInterval(() => {
      const now = new Date();
      notes.forEach((n) => {
        if (!n.notify || n.done || !n.date) return;
        const due = new Date(n.date + 'T09:00:00');
        const diffMin = (due - now) / 60000;
        const mins = n.notifyMin || 30;
        if (diffMin > 0 && diffMin <= mins && diffMin > mins - 1) {
          addToast(
            `"${n.title}" 마감이 ${
              mins < 60 ? mins + '분' : mins / 60 + '시간'
            } 남았습니다!`,
            'warn',
            '🔔'
          );
        }
      });
    }, 60000);
    return () => clearInterval(check);
  }, [notes, addToast]);

  /* on load: alert today's due */
  useEffect(() => {
    const todayDue = notes.filter(
      (n) => !n.done && n.notify && dateStatus(n.date) === 'today'
    );
    if (todayDue.length > 0)
      addToast(`오늘 마감 알림 ${todayDue.length}개가 있습니다`, 'warn', '🔔');
  }, []);

  /* derived */
  const allTags = [...new Set(notes.flatMap((n) => n.tags || []))];
  const editNote =
    modal && modal !== 'new' ? notes.find((n) => n.id === modal) : null;

  const filtered = notes
    .filter((n) => {
      if (curCat !== 'all' && n.cat !== curCat) return false;
      if (curImp && n.imp !== curImp) return false;
      if (curTag && !(n.tags || []).includes(curTag)) return false;
      if (curDue) {
        const s = dateStatus(n.date);
        if (curDue === 'today' && s !== 'today') return false;
        if (curDue === 'past' && s !== 'past') return false;
      }
      if (search) {
        const q = search.toLowerCase();
        return (
          n.title.toLowerCase().includes(q) ||
          n.body.toLowerCase().includes(q) ||
          (n.tags || []).some((t) => t.toLowerCase().includes(q))
        );
      }
      return true;
    })
    .sort((a, b) => {
      if (a.done !== b.done) return a.done ? 1 : -1;
      return (a.order ?? 999) - (b.order ?? 999);
    });

  const counts = Object.fromEntries(
    ['all', ...Object.keys(cats)].map((k) => [
      k,
      k === 'all' ? notes.length : notes.filter((n) => n.cat === k).length,
    ])
  );

  /* note actions */
  function saveNote(data) {
    if (editNote) {
      setNotes((ns) =>
        ns.map((n) => (n.id === editNote.id ? { ...n, ...data } : n))
      );
      addToast('노트가 수정되었습니다', 'success', '✏️');
    } else {
      const newNote = { id: nextId, done: false, order: notes.length, ...data };
      setNotes((ns) => [
        newNote,
        ...ns.map((n) => ({ ...n, order: (n.order ?? 0) + 1 })),
      ]);
      setNextId((id) => id + 1);
      addToast('노트가 추가되었습니다', 'success', '✨');
    }
    setModal(null);
  }

  function delNote(id) {
    setNotes((ns) => ns.filter((n) => n.id !== id));
    addToast('노트가 삭제되었습니다', 'danger', '🗑️');
  }

  function saveCats(newCats) {
    setCats(newCats);
    setCatEditorOpen(false);
    addToast('카테고리가 저장되었습니다', 'success', '🎨');
  }

  /* drag & drop */
  function handleDrop(targetId) {
    if (dragId === null || dragId === targetId) {
      setDragId(null);
      setDragOverId(null);
      return;
    }
    setNotes((ns) => {
      const arr = [...ns];
      const fromIdx = arr.findIndex((n) => n.id === dragId);
      const toIdx = arr.findIndex((n) => n.id === targetId);
      const [moved] = arr.splice(fromIdx, 1);
      arr.splice(toIdx, 0, moved);
      return arr.map((n, i) => ({ ...n, order: i }));
    });
    setDragId(null);
    setDragOverId(null);
  }

  function sideFilter(type, val) {
    setCurCat('all');
    setCurImp(null);
    setCurDue(null);
    setCurTag(null);
    if (type === 'cat') setCurCat(val);
    if (type === 'imp') setCurImp(val);
    if (type === 'due') setCurDue(val);
    if (type === 'tag') setCurTag(val);
  }

  const activeKey =
    curCat !== 'all'
      ? `cat:${curCat}`
      : curImp
      ? `imp:${curImp}`
      : curDue
      ? `due:${curDue}`
      : curTag
      ? `tag:${curTag}`
      : 'cat:all';
  const pastCount = notes.filter(
    (n) => dateStatus(n.date) === 'past' && !n.done
  ).length;
  const todayCount = notes.filter((n) => dateStatus(n.date) === 'today').length;
  const notifyCount = notes.filter((n) => n.notify && !n.done).length;

  return (
    <div
      style={{
        display: 'flex',
        height: '100vh',
        fontFamily: FONT,
        background: '#F4F5F8',
        overflow: 'hidden',
      }}
    >
      <link
        href="https://fonts.googleapis.com/css2?family=Noto+Sans+KR:wght@400;500;600;700;900&display=swap"
        rel="stylesheet"
      />
      <ToastContainer
        toasts={toasts}
        onRemove={(id) => setToasts((ts) => ts.filter((t) => t.id !== id))}
      />

      {/* ── Sidebar ── */}
      <div
        style={{
          width: sideOpen ? 232 : 0,
          minWidth: sideOpen ? 232 : 0,
          background: '#1A1D2E',
          color: '#fff',
          display: 'flex',
          flexDirection: 'column',
          overflow: 'hidden',
          transition: 'width 0.25s, min-width 0.25s',
          flexShrink: 0,
        }}
      >
        <div style={{ padding: '20px 16px 12px', flexShrink: 0 }}>
          <div
            style={{
              fontSize: 20,
              fontWeight: 900,
              letterSpacing: -0.5,
              marginBottom: 2,
            }}
          >
            🧠 FocusNote
          </div>
          <div style={{ fontSize: 11, color: '#4B5563', fontWeight: 500 }}>
            ADHD를 위한 메모장
          </div>
        </div>

        <div style={{ flex: 1, overflowY: 'auto', padding: '0 8px 16px' }}>
          {/* categories */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              padding: '12px 8px 6px',
            }}
          >
            <span
              style={{
                fontSize: 10,
                fontWeight: 700,
                color: '#4B5563',
                letterSpacing: '0.1em',
              }}
            >
              카테고리
            </span>
            <button
              onClick={() => setCatEditorOpen(true)}
              style={{
                background: 'rgba(255,255,255,0.08)',
                border: 'none',
                borderRadius: 6,
                padding: '2px 8px',
                cursor: 'pointer',
                color: '#9CA3AF',
                fontSize: 11,
                fontWeight: 600,
                fontFamily: FONT,
              }}
            >
              편집
            </button>
          </div>
          <SideItem
            active={activeKey === 'cat:all'}
            onClick={() => sideFilter('cat', 'all')}
            color="#8B8FA8"
            label="전체"
            count={counts.all}
          />
          {Object.entries(cats).map(([k, v]) => (
            <SideItem
              key={k}
              active={activeKey === `cat:${k}`}
              onClick={() => sideFilter('cat', k)}
              color={v.color}
              label={v.label}
              count={counts[k] || 0}
            />
          ))}

          {/* importance */}
          <div
            style={{
              fontSize: 10,
              fontWeight: 700,
              color: '#4B5563',
              letterSpacing: '0.1em',
              padding: '16px 8px 6px',
            }}
          >
            중요도
          </div>
          {Object.entries(IMPS).map(([k, v]) => (
            <SideItem
              key={k}
              active={activeKey === `imp:${k}`}
              onClick={() => sideFilter('imp', k)}
              color={v.color}
              label={`${v.icon} ${v.label}`}
              count={notes.filter((n) => n.imp === k).length}
            />
          ))}

          {/* due */}
          <div
            style={{
              fontSize: 10,
              fontWeight: 700,
              color: '#4B5563',
              letterSpacing: '0.1em',
              padding: '16px 8px 6px',
            }}
          >
            마감
          </div>
          <SideItem
            active={activeKey === 'due:past'}
            onClick={() => sideFilter('due', 'past')}
            color="#C0392B"
            label="⚠️ 기한 초과"
            count={pastCount}
          />
          <SideItem
            active={activeKey === 'due:today'}
            onClick={() => sideFilter('due', 'today')}
            color="#2D7DD2"
            label="📅 오늘 마감"
            count={todayCount}
          />
          <SideItem
            active={false}
            onClick={() => {}}
            color="#1E7E34"
            label="🔔 알림 설정됨"
            count={notifyCount}
          />

          {/* tags */}
          {allTags.length > 0 && (
            <>
              <div
                style={{
                  fontSize: 10,
                  fontWeight: 700,
                  color: '#4B5563',
                  letterSpacing: '0.1em',
                  padding: '16px 8px 6px',
                }}
              >
                태그
              </div>
              {allTags.map((t) => (
                <SideItem
                  key={t}
                  active={activeKey === `tag:${t}`}
                  onClick={() => sideFilter('tag', t)}
                  color="#8B8FA8"
                  label={`#${t}`}
                  count={notes.filter((n) => (n.tags || []).includes(t)).length}
                />
              ))}
            </>
          )}
        </div>
      </div>

      {/* ── Main ── */}
      <div
        style={{
          flex: 1,
          display: 'flex',
          flexDirection: 'column',
          overflow: 'hidden',
          minWidth: 0,
        }}
      >
        {/* topbar */}
        <div
          style={{
            background: '#fff',
            borderBottom: '1px solid #E5E7EB',
            padding: '12px 16px',
            display: 'flex',
            alignItems: 'center',
            gap: 10,
            flexShrink: 0,
          }}
        >
          <button
            onClick={() => setSideOpen((o) => !o)}
            style={{
              background: 'none',
              border: 'none',
              cursor: 'pointer',
              fontSize: 20,
              padding: 4,
              color: '#6B7280',
            }}
          >
            ☰
          </button>
          <input
            type="text"
            placeholder="🔍  노트 / 태그 검색..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            style={{
              flex: 1,
              border: '1.5px solid #E5E7EB',
              borderRadius: 12,
              padding: '9px 14px',
              fontSize: 13,
              background: '#F9FAFB',
              color: '#1A1D2E',
              outline: 'none',
              fontFamily: FONT,
            }}
          />
          <button
            onClick={() => setModal('new')}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 6,
              background: '#1A1D2E',
              color: '#fff',
              border: 'none',
              borderRadius: 12,
              padding: '9px 16px',
              cursor: 'pointer',
              fontSize: 13,
              fontWeight: 700,
              whiteSpace: 'nowrap',
              fontFamily: FONT,
            }}
          >
            + 새 노트
          </button>
        </div>

        {/* stats strip */}
        <div
          style={{
            background: '#fff',
            borderBottom: '1px solid #E5E7EB',
            padding: '8px 16px',
            display: 'flex',
            gap: 8,
            flexShrink: 0,
            flexWrap: 'wrap',
          }}
        >
          {[
            { label: '전체', val: notes.length, bg: '#F0F1F5', col: '#374151' },
            {
              label: '긴급',
              val: notes.filter((n) => n.imp === 'high' && !n.done).length,
              bg: '#FDECEA',
              col: '#C0392B',
            },
            {
              label: '오늘 마감',
              val: todayCount,
              bg: '#E8F2FC',
              col: '#2D7DD2',
            },
            { label: '알림', val: notifyCount, bg: '#FEF3DB', col: '#B7770D' },
            {
              label: '완료',
              val: notes.filter((n) => n.done).length,
              bg: '#E6F4EA',
              col: '#1E7E34',
            },
          ].map((s) => (
            <div
              key={s.label}
              style={{
                background: s.bg,
                color: s.col,
                borderRadius: 10,
                padding: '4px 12px',
                fontSize: 12,
                fontWeight: 700,
                display: 'flex',
                gap: 6,
                alignItems: 'center',
              }}
            >
              <span style={{ fontSize: 16, fontWeight: 900 }}>{s.val}</span>
              {s.label}
            </div>
          ))}
          <div
            style={{
              marginLeft: 'auto',
              fontSize: 12,
              color: '#9CA3AF',
              fontFamily: FONT,
              display: 'flex',
              alignItems: 'center',
              gap: 4,
            }}
          >
            <span>⠿</span> 드래그로 순서 변경
          </div>
        </div>

        {/* notes grid */}
        <div style={{ flex: 1, overflowY: 'auto', padding: 16 }}>
          {filtered.length === 0 ? (
            <div
              style={{
                textAlign: 'center',
                padding: '60px 16px',
                color: '#9CA3AF',
              }}
            >
              <div style={{ fontSize: 40, marginBottom: 12 }}>📭</div>
              <div style={{ fontSize: 14, fontWeight: 600 }}>노트가 없어요</div>
              <div style={{ fontSize: 12, marginTop: 4 }}>
                새 노트를 추가해보세요
              </div>
            </div>
          ) : (
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))',
                gap: 12,
              }}
            >
              {filtered.map((n) => (
                <NoteCard
                  key={n.id}
                  note={n}
                  cats={cats}
                  onDone={(id) => {
                    setNotes((ns) =>
                      ns.map((x) => (x.id === id ? { ...x, done: !x.done } : x))
                    );
                    addToast(
                      notes.find((x) => x.id === id)?.done
                        ? '미완료로 변경'
                        : '완료!',
                      'success',
                      '✓'
                    );
                  }}
                  onEdit={(id) => setModal(id)}
                  onDelete={delNote}
                  onDragStart={() => setDragId(n.id)}
                  onDragOver={() => setDragOverId(n.id)}
                  onDrop={() => handleDrop(n.id)}
                  isDragging={dragId === n.id}
                  isDragOver={dragOverId === n.id && dragId !== n.id}
                />
              ))}
            </div>
          )}
        </div>
      </div>

      {modal && (
        <NoteModal
          note={editNote}
          cats={cats}
          allTags={allTags}
          onSave={saveNote}
          onClose={() => setModal(null)}
        />
      )}
      {catEditorOpen && (
        <CatEditorModal
          cats={cats}
          onSave={saveCats}
          onClose={() => setCatEditorOpen(false)}
        />
      )}
    </div>
  );
}
