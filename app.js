import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  SafeAreaView,
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  TextInput,
  Modal,
  StyleSheet,
  Image,
  useWindowDimensions,
  I18nManager,
} from 'react-native';

// ==================== نقاط الربط المستقبلية (إنتاج OBA ONE) ====================
// 1. الصوت الجماعي (RTC - 8 مقاعد): اربط ZegoCloud / Agora / LiveKit عبر توكن من الخادم.
// 2. الرصيد والهدايا والـ Combo: استبدل التحديثات المحلية بطلبات API + WebSocket من الخادم.
// 3. نتائج الألعاب: اجعل حساب الفوز والتحقق من الرهان على الخادم لمنع التلاعب.

// ==================== أصول اللعبة (gameAssets) ====================
const GAME_ASSETS = {
  TOM_5: { emoji: '🍅', source: null },
  CAB_5: { emoji: '🥬', source: null },
  CORN_5: { emoji: '🌽', source: null },
  CAR_5: { emoji: '🥕', source: null },
  HOT_10: { emoji: '🌭', source: null },
  BBQ_15: { emoji: '🍢', source: null },
  LEG_25: { emoji: '🍗', source: null },
  MEAT_45: { emoji: '🥩', source: null },

  FR_1: { emoji: '🍓', source: null },
  FR_2: { emoji: '🍌', source: null },
  FR_3: { emoji: '🍉', source: null },
  FR_4: { emoji: '🍒', source: null },
  FR_5: { emoji: '🍇', source: null },
  FR_6: { emoji: '🍊', source: null },
  FR_7: { emoji: '🫐', source: null },
  FR_8: { emoji: '🍋', source: null },

  CR_15: { emoji: '🚀', source: null },
  CR_25: { emoji: '🚀', source: null },
  CR_40: { emoji: '🚀', source: null },
  CR_80: { emoji: '🚀', source: null },

  SL_5: { emoji: '🍒', source: null },
  SL_10: { emoji: '🔔', source: null },
  SL_20: { emoji: 'BAR', source: null },
  SL_70: { emoji: '777', source: null },

  VW_2: { emoji: '🚘', source: null },
  BMW_5: { emoji: '🚙', source: null },
  BENZ_8: { emoji: '🚗', source: null },
  BMW_18: { emoji: '🛡️', source: null },
  FER_66: { emoji: '🐎', source: null },
  LAM_50: { emoji: '🐂', source: null },
  BUG_100: { emoji: '⚡', source: null },
  BENT_88: { emoji: '👑', source: null },
  POR_30: { emoji: '🏁', source: null },
  LR_20: { emoji: '🏔️', source: null },
};

function getAsset(key, fallbackEmoji = '✨') {
  return GAME_ASSETS[key] || { emoji: fallbackEmoji, source: null };
}

// ==================== مكوّن الأيقونة (GameIcon) ====================
function GameIcon({ assetKey, fallbackEmoji = '✨', size = 24, style }) {
  const asset = getAsset(assetKey, fallbackEmoji);

  if (asset.source) {
    return (
      <Image
        source={asset.source}
        resizeMode="contain"
        style={[{ width: size, height: size }, style]}
      />
    );
  }

  return (
    <Text style={[{ fontSize: Math.round(size * 0.78), color: '#fff', fontWeight: '900' }, style]}>
      {asset.emoji}
    </Text>
  );
}

// ==================== ثوابت لعبة السباق ====================
const TRACK_SLOTS = [
  { code: 'BUGATTI', key: 'BUG_100', mult: 100 },
  { code: 'BMW', key: 'BMW_5', mult: 5 },
  { code: 'BENZ', key: 'BENZ_8', mult: 2 },
  { code: 'VW', key: 'VW_2', mult: 2 },
  { code: 'BENZ', key: 'BENZ_8', mult: 8 },
  { code: 'ROVER', key: 'LR_20', mult: 20 },
  { code: 'VW', key: 'VW_2', mult: 5 },
  { code: 'FERRARI', key: 'FER_66', mult: 66 },
  { code: 'LAMBO', key: 'LAM_50', mult: 50 },
  { code: 'PORSCHE', key: 'POR_30', mult: 30 },
  { code: 'BUGATTI', key: 'BUG_100', mult: 88 },
  { code: 'PORSCHE', key: 'POR_30', mult: 30 },
  { code: 'LAMBO', key: 'LAM_50', mult: 50 },
  { code: 'BMW', key: 'BMW_5', mult: 5 },
  { code: 'BENTLEY', key: 'BENT_88', mult: 88 },
  { code: 'ROVER', key: 'LR_20', mult: 20 },
  { code: 'BMW', key: 'BMW_18', mult: 18 },
  { code: 'BENZ', key: 'BENZ_8', mult: 8 },
  { code: 'FERRARI', key: 'FER_66', mult: 66 },
  { code: 'VW', key: 'VW_2', mult: 2 },
];

const RACE_BOARD = [
  { key: 'VW_2', code: 'VW', mult: 2, pool: '71.09M' },
  { key: 'BMW_5', code: 'BMW', mult: 5, pool: '34.84M' },
  { key: 'BENZ_8', code: 'BENZ', mult: 8, pool: '38.53M' },
  { key: 'BMW_18', code: 'BMW', mult: 18, pool: '24.43M' },
  { key: 'FER_66', code: 'FERRARI', mult: 66, pool: '17.63M' },
  { key: 'LAM_50', code: 'LAMBO', mult: 50, pool: '17.45M' },
  { key: 'BUG_100', code: 'BUGATTI', mult: 100, pool: '16.69M' },
  { key: 'BENT_88', code: 'BENTLEY', mult: 88, pool: '16.47M' },
  { key: 'POR_30', code: 'PORSCHE', mult: 30, pool: '17.18M' },
  { key: 'LR_20', code: 'ROVER', mult: 20, pool: '18.67M' },
];

// ==================== ثوابت الألعاب الأخرى ====================
const CHEF_RING = [
  { key: 'TOM_5', multLabel: '×5', mult: 5 },
  { key: 'CAB_5', multLabel: '×5', mult: 5 },
  { key: 'CORN_5', multLabel: '×5', mult: 5 },
  { key: 'CAR_5', multLabel: '×5', mult: 5 },
  { key: 'HOT_10', multLabel: '×10', mult: 10 },
  { key: 'BBQ_15', multLabel: '×15', mult: 15 },
  { key: 'LEG_25', multLabel: '×25', mult: 25 },
  { key: 'MEAT_45', multLabel: '×45', mult: 45 },
];

const FRUIT_GRID = [
  { key: 'FR_1', sub: '5x', mult: 5 },
  { key: 'FR_2', sub: '5x', mult: 5 },
  { key: 'FR_3', sub: '5x', mult: 5 },
  { key: 'FR_4', sub: '40x', mult: 40 },
  { key: 'CENTER', sub: 'POOL', mult: 0, center: true },
  { key: 'FR_5', sub: '5x', mult: 5 },
  { key: 'FR_6', sub: '20x', mult: 20 },
  { key: 'FR_7', sub: '10x', mult: 10 },
  { key: 'FR_8', sub: '10x', mult: 10 },
];

const SLOT_KEYS = ['SL_70', 'SL_20', 'SL_5', 'SL_10'];
const CHIPS = [3000, 5000, 50000, 100000, 1000000];

// ==================== ثوابت باقة الألعاب ====================
const GAME_PACK = [
  { id: 'race', name: 'سباق النخبة', badge: '20 خانة', icon: '🏎️' },
  { id: 'chef', name: 'وليمة الشيف', badge: 'GREEDY PRO', icon: '👨‍🍳' },
  { id: 'crash', name: 'الصاروخ الذهبي', badge: 'CRASH', icon: '🚀' },
  { id: 'fruit', name: 'سلة الحظ', badge: 'JACKPOT', icon: '🍓' },
  { id: 'slots', name: 'جواهر الليل', badge: 'SLOTS', icon: '🎰' },
];

// ==================== ثوابت الهدايا ====================
const GIFTS = [
  { id: 'rose', name: 'وردة', cost: 500, assetKey: 'FR_1', fallback: '🌹' },
  { id: 'car', name: 'سوبر كار', cost: 5000, assetKey: 'BUG_100', fallback: '🏎️' },
  { id: 'castle', name: 'قصر', cost: 25000, assetKey: 'BENT_88', fallback: '🏰' },
];

const COMBO_STEPS = [1, 5, 10, 25, 99];

// ==================== مكوّن لعبة السباق ====================
function RaceGame({ balance, onSpend, onWin }) {
  const [chip, setChip] = useState(5000);
  const [bets, setBets] = useState({});
  const [lastBets, setLastBets] = useState({});
  const [phase, setPhase] = useState('bet');
  const [countdown, setCountdown] = useState(10);
  const [trackIdx, setTrackIdx] = useState(0);
  const [winnerCell, setWinnerCell] = useState(null);
  const [history, setHistory] = useState(['VW', 'BMW', 'BENTLEY', 'BENZ', 'PORSCHE']);
  const [statusMsg, setStatusMsg] = useState('اختر الرهان — الجولة تبدأ تلقائياً');

  const betsRef = useRef(bets);
  betsRef.current = bets;
  const phaseRef = useRef(phase);
  phaseRef.current = phase;
  const trackIdxRef = useRef(trackIdx);
  trackIdxRef.current = trackIdx;

  useEffect(() => {
    const t = setInterval(() => {
      if (phaseRef.current === 'bet') {
        setCountdown((c) => {
          if (c > 1) return c - 1;
          setPhase('spin');
          setStatusMsg('جاري الدوران التلقائي...');
          return 0;
        });
      } else if (phaseRef.current === 'result') {
        setCountdown((c) => {
          if (c > 1) return c - 1;
          setWinnerCell(null);
          setBets({});
          setPhase('bet');
          setStatusMsg('جولة جديدة — ضع رهانك الآن');
          return 10;
        });
      }
    }, 1000);
    return () => clearInterval(t);
  }, []);

  useEffect(() => {
    if (phase !== 'spin') return;
    let ticks = 0;
    const spin = setInterval(() => {
      ticks += 1;
      const next = (trackIdxRef.current + 1) % TRACK_SLOTS.length;
      trackIdxRef.current = next;
      setTrackIdx(next);
      if (ticks >= 24) {
        clearInterval(spin);
        const slot = TRACK_SLOTS[next];
        const cell =
          RACE_BOARD.find((b) => b.code === slot.code && b.mult === slot.mult) ||
          RACE_BOARD.find((b) => b.code === slot.code) ||
          RACE_BOARD[0];
        const payout = (betsRef.current[cell.key] || 0) * cell.mult;
        if (payout > 0) onWin(payout);
        setHistory((h) => [cell.code, ...h.slice(0, 6)]);
        setWinnerCell(cell.key);
        setPhase('result');
        setCountdown(3);
        setStatusMsg(
          payout > 0
            ? `فوز! ${cell.code} X${cell.mult} (+${payout.toLocaleString()})`
            : `النتيجة: ${cell.code} X${cell.mult}`
        );
      }
    }, 110);
    return () => clearInterval(spin);
  }, [phase, onWin]);

  const placeBet = (key) => {
    if (phase !== 'bet' || balance < chip) return;
    // TODO(backend): تحقق من الرهان واخصم الرصيد عبر الخادم قبل التحديث المحلي.
    onSpend(chip);
    const next = { ...bets, [key]: (bets[key] || 0) + chip };
    setBets(next);
    setLastBets(next);
  };

  const repeatBet = () => {
    if (phase !== 'bet' || !Object.keys(lastBets).length) return;
    const total = Object.values(lastBets).reduce((a, b) => a + b, 0);
    if (total <= 0 || balance < total) return;
    onSpend(total);
    setBets({ ...lastBets });
  };

  const circleSlots = useMemo(() => {
    const r = 128;
    const c = 154;
    return TRACK_SLOTS.map((slot, idx) => {
      const a = (idx / TRACK_SLOTS.length) * Math.PI * 2 - Math.PI / 2;
      return { ...slot, idx, left: c + Math.cos(a) * r - 17, top: c + Math.sin(a) * r - 17 };
    });
  }, []);

  return (
    <View style={styles.raceCard}>
      <View style={styles.raceStatusBar}>
        <Text style={styles.raceStatusText}>{statusMsg}</Text>
        <Text style={styles.raceTimerText}>{phase === 'spin' ? 'SPIN' : `${countdown}s`}</Text>
      </View>

      <View style={styles.wheelOuter}>
        {circleSlots.map((slot) => (
          <View
            key={slot.idx}
            style={[
              styles.slot,
              { left: slot.left, top: slot.top },
              trackIdx === slot.idx && styles.slotActive,
            ]}
          >
            <GameIcon assetKey={slot.key} fallbackEmoji="🚗" size={18} />
          </View>
        ))}
        <View style={styles.innerBoard}>
          {RACE_BOARD.map((cell) => {
            const b = bets[cell.key] || 0;
            const win = winnerCell === cell.key;
            return (
              <TouchableOpacity
                key={cell.key}
                style={[styles.cell, b > 0 && styles.cellBet, win && styles.cellWin]}
                onPress={() => placeBet(cell.key)}
              >
                <View style={styles.rowCenter}>
                  <GameIcon assetKey={cell.key} fallbackEmoji="🚗" size={12} />
                  <Text style={styles.cellTop}> X{cell.mult}</Text>
                </View>
                <Text style={styles.cellSub}>
                  {b > 0 ? `رهان ${b.toLocaleString()}` : cell.pool}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>
      </View>

      <View style={styles.historyRow}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
          {history.map((h, i) => (
            <View key={`${h}-${i}`} style={styles.hPill}>
              <Text style={styles.hText}>{h}</Text>
            </View>
          ))}
        </ScrollView>
        <TouchableOpacity style={styles.repeatBtn} onPress={repeatBet}>
          <Text style={styles.repeatText}>REPEAT</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.chipsRow}>
        {CHIPS.map((v) => (
          <TouchableOpacity
            key={v}
            style={[styles.chip, chip === v && styles.chipActive]}
            onPress={() => setChip(v)}
          >
            <Text style={styles.chipText}>{v >= 1000000 ? '1M' : `${v / 1000}K`}</Text>
          </TouchableOpacity>
        ))}
      </View>
    </View>
  );
}

// ==================== مكوّن الألعاب الأخرى ====================
function OtherGames({ gameId, balance, onSpend, onWin }) {
  const { width } = useWindowDimensions();
  const stageSize = Math.max(228, Math.min(276, width - 76));
  const bubbleSize = stageSize < 255 ? 48 : 56;
  const center = stageSize / 2;
  const radius = center - bubbleSize / 2 - 6;

  const [chip, setChip] = useState(5000);
  const [bets, setBets] = useState({});
  const [lastBets, setLastBets] = useState({});
  const [phase, setPhase] = useState('bet');
  const [countdown, setCountdown] = useState(10);
  const [activeIdx, setActiveIdx] = useState(0);
  const [crashX, setCrashX] = useState(1.0);
  const [reels, setReels] = useState(['SL_5', 'SL_5', 'SL_20']);
  const [winnerKey, setWinnerKey] = useState(null);
  const [history, setHistory] = useState([]);
  const [status, setStatus] = useState('اختر رهانك — الجولة تبدأ تلقائياً');

  const betsRef = useRef(bets);
  betsRef.current = bets;
  const phaseRef = useRef(phase);
  phaseRef.current = phase;

  useEffect(() => {
    setBets({});
    setWinnerKey(null);
    setPhase('bet');
    setCountdown(10);
    setCrashX(1.0);
  }, [gameId]);

  useEffect(() => {
    const t = setInterval(() => {
      if (phaseRef.current === 'bet') {
        setCountdown((c) => {
          if (c > 1) return c - 1;
          setPhase('spin');
          setStatus('جاري الدوران...');
          return 0;
        });
      } else if (phaseRef.current === 'result') {
        setCountdown((c) => {
          if (c > 1) return c - 1;
          setWinnerKey(null);
          setBets({});
          setCrashX(1.0);
          setPhase('bet');
          setStatus('جولة جديدة — ضع رهانك');
          return 10;
        });
      }
    }, 1000);
    return () => clearInterval(t);
  }, []);

  useEffect(() => {
    if (phase !== 'spin') return;
    let ticks = 0;
    const iv = setInterval(() => {
      ticks += 1;
      setActiveIdx((i) => (i + 1) % 8);
      setCrashX((x) => Number((x + 0.22).toFixed(2)));
      setReels([
        SLOT_KEYS[Math.floor(Math.random() * SLOT_KEYS.length)],
        SLOT_KEYS[Math.floor(Math.random() * SLOT_KEYS.length)],
        SLOT_KEYS[Math.floor(Math.random() * SLOT_KEYS.length)],
      ]);

      if (ticks >= 16) {
        clearInterval(iv);
        let winKey = null;
        let mult = 1;
        let label = '';

        if (gameId === 'fruit') {
          const pool = FRUIT_GRID.filter((x) => !x.center);
          const pick = pool[Math.floor(Math.random() * pool.length)];
          winKey = pick.key;
          mult = pick.mult;
          label = `${pick.key} ${pick.sub}`;
        } else if (gameId === 'crash') {
          const opts = [
            { key: 'CR_15', mult: 1.5, label: '1.5X' },
            { key: 'CR_25', mult: 2.5, label: '2.5X' },
            { key: 'CR_40', mult: 4, label: '4.0X' },
            { key: 'CR_80', mult: 8, label: '8.0X' },
          ];
          const pick = opts[Math.floor(Math.random() * opts.length)];
          winKey = pick.key;
          mult = pick.mult;
          label = pick.label;
        } else if (gameId === 'slots') {
          const opts = [
            { key: 'SL_5', mult: 5, label: '×5' },
            { key: 'SL_10', mult: 10, label: '×10' },
            { key: 'SL_20', mult: 20, label: '×20' },
            { key: 'SL_70', mult: 70, label: '×70' },
          ];
          const pick = opts[Math.floor(Math.random() * opts.length)];
          winKey = pick.key;
          mult = pick.mult;
          label = pick.label;
        } else {
          const pick = CHEF_RING[Math.floor(Math.random() * CHEF_RING.length)];
          winKey = pick.key;
          mult = pick.mult;
          label = pick.multLabel;
        }

        const payout = Math.round((betsRef.current[winKey] || 0) * mult);
        if (payout > 0) onWin(payout);
        setWinnerKey(winKey);
        setHistory((h) => [label, ...h.slice(0, 6)]);
        setPhase('result');
        setCountdown(3);
        setStatus(payout > 0 ? `فوز ${label} (+${payout.toLocaleString()})` : `النتيجة: ${label}`);
      }
    }, 130);
    return () => clearInterval(iv);
  }, [phase, gameId, onWin]);

  const placeBet = (key) => {
    if (phase !== 'bet' || balance < chip) return;
    // TODO(backend): أرسل الرهان إلى الخادم لتسجيله والتحقق من الرصيد.
    onSpend(chip);
    const next = { ...bets, [key]: (bets[key] || 0) + chip };
    setBets(next);
    setLastBets(next);
  };

  const repeatBet = () => {
    if (phase !== 'bet' || !Object.keys(lastBets).length) return;
    const total = Object.values(lastBets).reduce((a, b) => a + b, 0);
    if (total <= 0 || balance < total) return;
    onSpend(total);
    setBets({ ...lastBets });
  };

  const ringCoords = useMemo(() => {
    return CHEF_RING.map((item, idx) => {
      const a = (idx / CHEF_RING.length) * Math.PI * 2 - Math.PI / 2;
      return {
        ...item,
        idx,
        left: center + Math.cos(a) * radius - bubbleSize / 2,
        top: center + Math.sin(a) * radius - bubbleSize / 2,
      };
    });
  }, [bubbleSize, center, radius]);

  return (
    <View style={styles.otherCard}>
      <View style={styles.otherTopRow}>
        <Text style={styles.otherStatus}>{status}</Text>
        <Text style={styles.otherTimer}>
          {phase === 'spin' ? `${crashX}X` : `${countdown}s`}
        </Text>
      </View>

      {gameId === 'chef' && (
        <View style={[styles.chefStage, { width: stageSize, height: stageSize }]}>
          {ringCoords.map((item) => {
            const b = bets[item.key] || 0;
            const win = winnerKey === item.key;
            return (
              <TouchableOpacity
                key={item.key}
                style={[
                  styles.bubble,
                  {
                    width: bubbleSize,
                    height: bubbleSize,
                    borderRadius: bubbleSize / 2,
                    left: item.left,
                    top: item.top,
                  },
                  phase === 'spin' && activeIdx === item.idx && styles.bubbleActive,
                  b > 0 && styles.cellBet,
                  win && styles.cellWin,
                ]}
                onPress={() => placeBet(item.key)}
              >
                <GameIcon assetKey={item.key} fallbackEmoji="🍽️" size={Math.round(bubbleSize * 0.45)} />
                <Text style={styles.bubbleText}>{b > 0 ? `${b / 1000}K` : item.multLabel}</Text>
              </TouchableOpacity>
            );
          })}
          <View
            style={[
              styles.chefCenter,
              {
                width: Math.round(stageSize * 0.42),
                height: Math.round(stageSize * 0.28),
                left: Math.round(stageSize * 0.29),
                top: Math.round(stageSize * 0.36),
              },
            ]}
          >
            <Text style={styles.chefTitle}>GREEDY PRO</Text>
            <Text style={styles.chefSub}>{phase === 'bet' ? `${countdown}s` : 'SPIN'}</Text>
          </View>
        </View>
      )}

      {gameId === 'fruit' && (
        <View style={styles.jackpotFrame}>
          <Text style={styles.jackpotBanner}>JACKPOT • 3×3</Text>
          <View style={styles.fruitGrid}>
            {FRUIT_GRID.map((cell) => {
              if (cell.center) {
                return (
                  <View key={cell.key} style={styles.fruitCenter}>
                    <Text style={styles.centerNum}>{phase === 'bet' ? countdown : '00'}</Text>
                  </View>
                );
              }
              const b = bets[cell.key] || 0;
              const win = winnerKey === cell.key;
              return (
                <TouchableOpacity
                  key={cell.key}
                  style={[styles.fruitCell, b > 0 && styles.cellBet, win && styles.cellWin]}
                  onPress={() => placeBet(cell.key)}
                >
                  <GameIcon assetKey={cell.key} fallbackEmoji="🍓" size={26} />
                  <Text style={styles.fruitSub}>{b > 0 ? b.toLocaleString() : cell.sub}</Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>
      )}

      {gameId === 'crash' && (
        <View style={styles.crashBox}>
          <View style={styles.crashGraph}>
            <GameIcon assetKey="CR_15" fallbackEmoji="🚀" size={32} />
            <Text style={styles.crashValue}>{crashX.toFixed(2)}X</Text>
          </View>
          <View style={styles.rowGap}>
            {[
              ['CR_15', '1.5X'],
              ['CR_25', '2.5X'],
              ['CR_40', '4.0X'],
              ['CR_80', '8.0X'],
            ].map(([k, lbl]) => (
              <TouchableOpacity
                key={k}
                style={[styles.crashOpt, bets[k] && styles.cellBet, winnerKey === k && styles.cellWin]}
                onPress={() => placeBet(k)}
              >
                <Text style={styles.whiteBold}>{lbl}</Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>
      )}

      {gameId === 'slots' && (
        <View style={styles.slotsFrame}>
          <View style={styles.reelsRow}>
            {reels.map((symKey, i) => (
              <View key={i} style={styles.reelBox}>
                <GameIcon assetKey={symKey} fallbackEmoji="🎰" size={28} style={{ tintColor: '#1c0c2e' }} />
              </View>
            ))}
          </View>
          <View style={styles.rowGap}>
            {[
              ['SL_5', '×5'],
              ['SL_10', '×10'],
              ['SL_20', '×20'],
              ['SL_70', '×70'],
            ].map(([k, lbl]) => (
              <TouchableOpacity
                key={k}
                style={[styles.crashOpt, bets[k] && styles.cellBet, winnerKey === k && styles.cellWin]}
                onPress={() => placeBet(k)}
              >
                <Text style={styles.whiteBold}>{lbl}</Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>
      )}

      <View style={styles.historyRow}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
          {history.map((h, i) => (
            <View key={`${h}-${i}`} style={styles.hPill}>
              <Text style={styles.hText}>{h}</Text>
            </View>
          ))}
        </ScrollView>
        <TouchableOpacity style={styles.repeatBtn} onPress={repeatBet}>
          <Text style={styles.repeatText}>REPEAT</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.chipsRow}>
        {CHIPS.map((v) => (
          <TouchableOpacity
            key={v}
            style={[styles.chip, chip === v && styles.chipActive]}
            onPress={() => setChip(v)}
          >
            <Text style={styles.chipText}>{v >= 1000000 ? '1M' : `${v / 1000}K`}</Text>
          </TouchableOpacity>
        ))}
      </View>
    </View>
  );
}

// ==================== مكوّن باقة الألعاب (GameHubModal) ====================
function GameHubModal({ visible, onClose, balance, onSpend, onWin }) {
  const [selectedGame, setSelectedGame] = useState(null);
  const currentMeta = GAME_PACK.find((g) => g.id === selectedGame);

  const handleClose = () => {
    setSelectedGame(null);
    onClose();
  };

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={handleClose}>
      <View style={styles.hubBackdrop}>
        <View style={styles.hubSheet}>
          <View style={styles.hubHeader}>
            <View style={styles.rowGap}>
              {selectedGame && (
                <TouchableOpacity style={styles.hubBackBtn} onPress={() => setSelectedGame(null)}>
                  <Text style={styles.hubBackText}>← الباقة</Text>
                </TouchableOpacity>
              )}
              <Text style={styles.hubTitle}>
                {currentMeta ? `${currentMeta.icon} ${currentMeta.name}` : '🎮 باقة الألعاب • OBA ONE'}
              </Text>
            </View>

            <View style={styles.rowGap}>
              <View style={styles.hubBalancePill}>
                <Text style={styles.hubBalanceText}>🪙 {balance.toLocaleString()}</Text>
              </View>
              <TouchableOpacity onPress={handleClose}>
                <Text style={styles.hubCloseText}>✕</Text>
              </TouchableOpacity>
            </View>
          </View>

          <ScrollView contentContainerStyle={styles.hubScroll} showsVerticalScrollIndicator={false}>
            {!selectedGame ? (
              <View style={styles.packGrid}>
                {GAME_PACK.map((game) => (
                  <TouchableOpacity
                    key={game.id}
                    style={styles.gameTile}
                    onPress={() => setSelectedGame(game.id)}
                  >
                    <Text style={styles.tileIcon}>{game.icon}</Text>
                    <Text style={styles.tileName}>{game.name}</Text>
                    <Text style={styles.tileBadge}>{game.badge}</Text>
                  </TouchableOpacity>
                ))}
              </View>
            ) : selectedGame === 'race' ? (
              <RaceGame balance={balance} onSpend={onSpend} onWin={onWin} />
            ) : (
              <OtherGames gameId={selectedGame} balance={balance} onSpend={onSpend} onWin={onWin} />
            )}
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

// ==================== مكوّن إرسال الهدية (GiftModal) ====================
function GiftModal({
  visible,
  onClose,
  seats,
  selectedSeatId,
  onSelectSeat,
  balance,
  onSendGift,
  activeCombo,
}) {
  const [selectedGift, setSelectedGift] = useState(GIFTS[0]);
  const [burstCount, setBurstCount] = useState(1);

  const totalCost = selectedGift.cost * burstCount;
  const targetSeat = seats.find((s) => s.id === selectedSeatId) || seats[0];

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <View style={styles.giftBackdrop}>
        <View style={styles.giftSheet}>
          <View style={styles.giftTopRow}>
            <Text style={styles.giftTitle}>إرسال هدية • OBA ONE</Text>
            <TouchableOpacity onPress={onClose}>
              <Text style={styles.giftCloseText}>✕</Text>
            </TouchableOpacity>
          </View>

          <Text style={styles.giftSubLabel}>اختر المقعد المستلم:</Text>
          <View style={styles.giftSeatsRow}>
            {seats.map((s) => {
              const active = s.id === selectedSeatId;
              return (
                <TouchableOpacity
                  key={s.id}
                  style={[styles.giftSeatChip, active && styles.giftSeatChipActive]}
                  onPress={() => onSelectSeat(s.id)}
                >
                  <Text style={[styles.giftSeatChipText, active && styles.darkText]}>
                    {s.id}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>

          <Text style={styles.giftSubLabel}>اختر الهدية:</Text>
          <View style={styles.giftGiftsGrid}>
            {GIFTS.map((g) => {
              const active = g.id === selectedGift.id;
              return (
                <TouchableOpacity
                  key={g.id}
                  style={[styles.giftCard, active && styles.giftCardActive]}
                  onPress={() => setSelectedGift(g)}
                >
                  <GameIcon assetKey={g.assetKey} fallbackEmoji={g.fallback} size={30} />
                  <Text style={styles.giftName}>{g.name}</Text>
                  <Text style={styles.giftCost}>🪙 {g.cost.toLocaleString()}</Text>
                </TouchableOpacity>
              );
            })}
          </View>

          <Text style={styles.giftSubLabel}>كمية Combo السريعة:</Text>
          <View style={styles.giftComboRow}>
            {COMBO_STEPS.map((n) => (
              <TouchableOpacity
                key={n}
                style={[styles.giftComboChip, burstCount === n && styles.giftComboChipActive]}
                onPress={() => setBurstCount(n)}
              >
                <Text style={[styles.giftComboText, burstCount === n && styles.darkText]}>
                  ×{n}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          {activeCombo && (
            <View style={styles.liveComboBox}>
              <Text style={styles.liveComboText}>
                🔥 Combo نشط: {activeCombo.giftName} → مقعد {activeCombo.seatId} (×{activeCombo.count})
              </Text>
            </View>
          )}

          <View style={styles.giftFooterRow}>
            <View>
              <Text style={styles.giftMuted}>الرصيد: 🪙 {balance.toLocaleString()}</Text>
              <Text style={styles.giftTotalText}>
                الإجمالي إلى ({targetSeat?.name || 'المضيف'}): 🪙 {totalCost.toLocaleString()}
              </Text>
            </View>

            <TouchableOpacity
              style={[styles.giftSendBtn, balance < totalCost && styles.giftSendBtnDisabled]}
              disabled={balance < totalCost}
              onPress={() => onSendGift(selectedGift, targetSeat, burstCount)}
            >
              <Text style={styles.giftSendBtnText}>
                {activeCombo && activeCombo.giftId === selectedGift.id && activeCombo.seatId === targetSeat?.id
                  ? `Combo ×${activeCombo.count + burstCount}`
                  : 'إرسال'}
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
}

// ==================== ثوابت التطبيق ====================
const INITIAL_ROOMS = [
  { id: 'r1', title: 'غرفة السهر VIP', host: 'Bos Isl', listeners: 148, tag: 'VIP' },
  { id: 'r2', title: 'تحدي سباق النخبة', host: 'ليلى', listeners: 92, tag: 'ألعاب' },
  { id: 'r3', title: 'مجلس OBA ONE', host: 'كريم', listeners: 64, tag: 'سهر' },
];

// ==================== المكوّن الرئيسي ====================
export default function App() {
  const [tab, setTab] = useState('home');
  const [balance, setBalance] = useState(350000);
  const [diamonds, setDiamonds] = useState(12400);
  const [vip, setVip] = useState(5);

  const [rooms, setRooms] = useState(INITIAL_ROOMS);
  const [activeRoom, setActiveRoom] = useState(INITIAL_ROOMS[0]);
  const [minimized, setMinimized] = useState(false);
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('الكل');
  const [createOpen, setCreateOpen] = useState(false);
  const [newRoomName, setNewRoomName] = useState('');

  const [seats, setSeats] = useState(
    Array.from({ length: 8 }, (_, i) => ({
      id: i + 1,
      name: i === 0 ? 'المضيف' : `مقعد ${i + 1}`,
      taken: i === 0,
      muted: false,
    }))
  );
  const [roomChat, setRoomChat] = useState([
    { id: '1', user: 'سارة', text: 'أهلاً في غرفة OBA ONE ✨' },
  ]);
  const [roomMsg, setRoomMsg] = useState('');
  const [toast, setToast] = useState(null);

  const [moments, setMoments] = useState([
    { id: 'm1', author: 'ليلى', text: 'أقوى سهرة صوتية اليوم في OBA ONE، مين جاهز لسباق النخبة؟', likes: 38 },
  ]);
  const [momentText, setMomentText] = useState('');

  const [dms, setDms] = useState(['وكالة OBA ONE: متاح الشحن 24/7']);
  const [dmText, setDmText] = useState('');

  const [meSub, setMeSub] = useState('bag');
  const [items, setItems] = useState([
    { id: 'f1', title: 'إطار التاج الذهبي', price: 15000, owned: true, equipped: true },
    { id: 'c1', title: 'سيارة دخول نيون', price: 45000, owned: false, equipped: false },
  ]);

  // حالة باقة الألعاب (GameHubModal)
  const [gameHubOpen, setGameHubOpen] = useState(false);

  // حالة الهدايا والـ Combo (GiftModal)
  const [giftModalOpen, setGiftModalOpen] = useState(false);
  const [selectedSeatId, setSelectedSeatId] = useState(1);
  const [comboState, setComboState] = useState(null);
  const comboTimerRef = useRef(null);
  const toastTimerRef = useRef(null);

  // تنظيف المؤقتات عند إلغاء تحميل المكوّن لتجنب تسرب الذاكرة
  useEffect(() => {
    return () => {
      if (comboTimerRef.current) clearTimeout(comboTimerRef.current);
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    };
  }, []);

  const notify = (msg) => {
    setToast(msg);
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => setToast(null), 2200);
  };

  const spend = (n) => setBalance((b) => Math.max(0, b - n));
  const win = (n) => setBalance((b) => b + n);

  // ---- إرسال هدية + Combo ----
  const handleSendGift = (gift, targetSeat, burstCount) => {
    const totalCost = gift.cost * burstCount;
    if (balance < totalCost) return notify('الرصيد غير كافٍ');

    // TODO(backend): نفّذ خصم العملات وإضافة الماس وبث الـ Combo عبر WebSocket من الخادم.
    spend(totalCost);
    setDiamonds((d) => d + Math.round(totalCost * 0.4));

    setComboState((prev) => {
      const isSameCombo =
        prev && prev.giftId === gift.id && prev.seatId === targetSeat.id;
      const nextCount = (isSameCombo ? prev.count : 0) + burstCount;

      if (comboTimerRef.current) clearTimeout(comboTimerRef.current);
      comboTimerRef.current = setTimeout(() => {
        setComboState(null);
      }, 5000);

      return {
        giftId: gift.id,
        giftName: gift.name,
        seatId: targetSeat.id,
        count: nextCount,
      };
    });

    setRoomChat((p) => [
      ...p.slice(-8),
      {
        id: String(Date.now()),
        user: 'نظام الهدايا',
        text: `أرسل ${gift.fallback} ${gift.name} ×${burstCount} إلى ${targetSeat.name}`,
      },
    ]);
    notify(`🔥 ${gift.name} إلى مقعد ${targetSeat.id}`);
  };

  const createRoom = () => {
    const title = newRoomName.trim();
    if (!title) return;
    const room = { id: `r_${Date.now()}`, title, host: 'أنت', listeners: 1, tag: 'VIP' };
    setRooms((prev) => [room, ...prev]);
    setActiveRoom(room);
    setNewRoomName('');
    setCreateOpen(false);
    setMinimized(false);
    setTab('room');
  };

  const buyOrEquip = (id) => {
    setItems((prev) =>
      prev.map((it) => {
        if (it.id !== id) return { ...it, equipped: it.owned ? false : it.equipped };
        if (!it.owned) {
          if (balance < it.price) {
            notify('الرصيد غير كافٍ للشراء');
            return it;
          }
          spend(it.price);
          return { ...it, owned: true, equipped: true };
        }
        return { ...it, equipped: true };
      })
    );
  };

  const filteredRooms = rooms.filter(
    (r) =>
      (category === 'الكل' || r.tag === category) &&
      (!search.trim() || r.title.includes(search.trim()) || r.host.includes(search.trim()))
  );

  const equippedFrame = items.find((i) => i.equipped);

  return (
    <SafeAreaView style={[styles.safe, { writingDirection: I18nManager.isRTL ? 'rtl' : 'ltr' }]}>
      <View style={styles.header}>
        <Text style={styles.brand}>OBA ONE</Text>
        <View style={styles.rowGap}>
          <TouchableOpacity
            style={styles.pill}
            onPress={() => {
              setTab('me');
              setMeSub('wallet');
            }}
          >
            <Text style={styles.pillText}>🪙 {balance.toLocaleString()}</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.createBtn} onPress={() => setCreateOpen(true)}>
            <Text style={styles.createBtnText}>+ غرفة</Text>
          </TouchableOpacity>
        </View>
      </View>

      {toast && (
        <View style={styles.toast}>
          <Text style={styles.toastText}>{toast}</Text>
        </View>
      )}

      <ScrollView contentContainerStyle={styles.scroll}>
        {tab === 'home' && (
          <View>
            <View style={styles.banner}>
              <Text style={styles.gold}>OBA ONE • موسم السهر والهدايا • VIP {vip}</Text>
              <Text style={styles.muted}>ادخل الغرفة وجرّب باقة الألعاب الخمس</Text>
            </View>
            <TextInput
              style={styles.input}
              placeholder="ابحث عن غرفة أو مضيف..."
              placeholderTextColor="#9c92bc"
              value={search}
              onChangeText={setSearch}
            />
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 8 }}>
              {['الكل', 'VIP', 'ألعاب', 'سهر'].map((c) => (
                <TouchableOpacity
                  key={c}
                  style={[styles.chip, category === c && styles.chipActive]}
                  onPress={() => setCategory(c)}
                >
                  <Text style={styles.chipText}>{c}</Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
            {filteredRooms.map((r) => (
              <TouchableOpacity
                key={r.id}
                style={styles.cardRow}
                onPress={() => {
                  setActiveRoom(r);
                  setMinimized(false);
                  setTab('room');
                }}
              >
                <View>
                  <Text style={styles.title}>🎙️ {r.title}</Text>
                  <Text style={styles.muted}>
                    المضيف: {r.host} • {r.tag}
                  </Text>
                </View>
                <Text style={styles.gold}>👥 {r.listeners}</Text>
              </TouchableOpacity>
            ))}
          </View>
        )}

        {tab === 'moments' && (
          <View>
            <View style={styles.card}>
              <TextInput
                style={styles.input}
                placeholder="شارك لحظتك..."
                placeholderTextColor="#9c92bc"
                value={momentText}
                onChangeText={setMomentText}
              />
              <TouchableOpacity
                style={styles.goldBtn}
                onPress={() => {
                  if (!momentText.trim()) return;
                  setMoments((m) => [
                    { id: String(Date.now()), author: 'أنت', text: momentText.trim(), likes: 0 },
                    ...m,
                  ]);
                  setMomentText('');
                }}
              >
                <Text style={styles.goldBtnText}>نشر</Text>
              </TouchableOpacity>
            </View>
            {moments.map((m) => (
              <View key={m.id} style={styles.card}>
                <Text style={styles.gold}>{m.author}</Text>
                <Text style={styles.text}>{m.text}</Text>
                <TouchableOpacity
                  onPress={() =>
                    setMoments((list) =>
                      list.map((x) => (x.id === m.id ? { ...x, likes: x.likes + 1 } : x))
                    )
                  }
                >
                  <Text style={styles.gold}>❤️ {m.likes}</Text>
                </TouchableOpacity>
              </View>
            ))}
          </View>
        )}

        {tab === 'room' && (
          <View>
            <View style={styles.card}>
              <View style={styles.rowBetween}>
                <Text style={styles.title}>{activeRoom.title}</Text>
                <TouchableOpacity
                  style={styles.smallBtn}
                  onPress={() => {
                    setMinimized(true);
                    setTab('home');
                  }}
                >
                  <Text style={styles.smallBtnText}>تصغير</Text>
                </TouchableOpacity>
              </View>
              <View style={styles.seatsGrid}>
                {seats.map((s) => (
                  <TouchableOpacity
                    key={s.id}
                    style={[styles.seat, s.taken && styles.seatTaken]}
                    onPress={() =>
                      // TODO(backend): اربط تبديل المقعد وكتم الصوت بـ RTC SDK (ZegoCloud / Agora).
                      setSeats((prev) =>
                        prev.map((x) =>
                          x.id === s.id
                            ? x.taken
                              ? { ...x, muted: !x.muted }
                              : { ...x, taken: true, name: 'أنت', muted: false }
                            : x
                        )
                      )
                    }
                  >
                    <Text style={styles.seatIcon}>{s.taken ? (s.muted ? '🔇' : '🎙️') : '➕'}</Text>
                    <Text style={styles.seatText} numberOfLines={1}>
                      {s.name}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>

              {/* أزرار الهدايا + باقة الألعاب */}
              <View style={[styles.rowBetween, { marginTop: 10 }]}>
                <TouchableOpacity
                  style={styles.goldBtnSmall}
                  onPress={() => setGiftModalOpen(true)}
                >
                  <Text style={styles.goldBtnText}>🎁 إرسال هدية / Combo</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={styles.packBtn}
                  onPress={() => setGameHubOpen(true)}
                >
                  <Text style={styles.packBtnText}>🎮 باقة الألعاب (5)</Text>
                </TouchableOpacity>
              </View>

              {/* شريط Combo النشط */}
              {comboState && (
                <View style={styles.comboBadge}>
                  <Text style={styles.comboBadgeText}>
                    🔥 {comboState.giftName} ×{comboState.count} (مقعد {comboState.seatId})
                  </Text>
                </View>
              )}
            </View>

            <View style={styles.card}>
              {roomChat.map((c) => (
                <Text key={c.id} style={styles.text}>
                  <Text style={styles.gold}>{c.user}: </Text>
                  {c.text}
                </Text>
              ))}
              <View style={styles.rowGap}>
                <TextInput
                  style={[styles.input, { flex: 1, marginBottom: 0 }]}
                  placeholder="اكتب رسالة في الغرفة..."
                  placeholderTextColor="#9c92bc"
                  value={roomMsg}
                  onChangeText={setRoomMsg}
                />
                <TouchableOpacity
                  style={styles.goldBtnSmall}
                  onPress={() => {
                    if (!roomMsg.trim()) return;
                    setRoomChat((p) => [
                      ...p.slice(-8),
                      { id: String(Date.now()), user: 'أنت', text: roomMsg.trim() },
                    ]);
                    setRoomMsg('');
                  }}
                >
                  <Text style={styles.goldBtnText}>إرسال</Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        )}

        {tab === 'chat' && (
          <View style={styles.card}>
            {dms.map((d, i) => (
              <Text key={i} style={styles.text}>
                {d}
              </Text>
            ))}
            <View style={styles.rowGap}>
              <TextInput
                style={[styles.input, { flex: 1, marginBottom: 0 }]}
                placeholder="رسالة خاصة..."
                placeholderTextColor="#9c92bc"
                value={dmText}
                onChangeText={setDmText}
              />
              <TouchableOpacity
                style={styles.goldBtnSmall}
                onPress={() => {
                  if (!dmText.trim()) return;
                  setDms((x) => [...x, `أنت: ${dmText.trim()}`]);
                  setDmText('');
                }}
              >
                <Text style={styles.goldBtnText}>إرسال</Text>
              </TouchableOpacity>
            </View>
          </View>
        )}

        {tab === 'me' && (
          <View>
            <View style={styles.card}>
              <Text style={styles.title}>حسابي • OBA ONE • VIP {vip}</Text>
              <Text style={styles.muted}>
                الإطار المجهّز: {equippedFrame ? equippedFrame.title : 'بدون'}
              </Text>
              <View style={[styles.rowGap, { marginTop: 8 }]}>
                {[
                  ['bag', 'المتجر'],
                  ['wallet', 'المحفظة'],
                  ['agency', 'الوكالة'],
                ].map(([k, l]) => (
                  <TouchableOpacity
                    key={k}
                    style={[styles.chip, meSub === k && styles.chipActive]}
                    onPress={() => setMeSub(k)}
                  >
                    <Text style={styles.chipText}>{l}</Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>

            {meSub === 'bag' && (
              <View style={styles.card}>
                {items.map((it) => (
                  <View key={it.id} style={styles.rowBetween}>
                    <Text style={styles.text}>
                      {it.title} ({it.price.toLocaleString()})
                    </Text>
                    <TouchableOpacity style={styles.smallBtn} onPress={() => buyOrEquip(it.id)}>
                      <Text style={styles.smallBtnText}>
                        {it.equipped ? 'مجهّز' : it.owned ? 'تجهيز' : 'شراء'}
                      </Text>
                    </TouchableOpacity>
                  </View>
                ))}
              </View>
            )}

            {meSub === 'wallet' && (
              <View style={styles.card}>
                <Text style={styles.text}>
                  العملات: {balance.toLocaleString()} • الماس: {diamonds.toLocaleString()}
                </Text>
                <TouchableOpacity
                  style={[styles.goldBtn, { marginTop: 8 }]}
                  onPress={() => {
                    win(200000);
                    setVip((v) => Math.min(10, v + 1));
                  }}
                >
                  <Text style={styles.goldBtnText}>شحن تجريبي (+200,000)</Text>
                </TouchableOpacity>
              </View>
            )}

            {meSub === 'agency' && (
              <View style={styles.card}>
                <Text style={styles.title}>وكالة OBA ONE</Text>
                <Text style={styles.muted}>المضيفون النشطون: 24 • عمولة الشحن: 12%</Text>
              </View>
            )}
          </View>
        )}
      </ScrollView>

      {minimized && tab !== 'room' && (
        <TouchableOpacity
          style={styles.mini}
          onPress={() => {
            setMinimized(false);
            setTab('room');
          }}
        >
          <Text style={styles.gold}>🎙️ {activeRoom.title} — عودة</Text>
        </TouchableOpacity>
      )}

      <View style={styles.nav}>
        {[
          ['home', 'الرئيسية'],
          ['moments', 'اللحظات'],
          ['room', 'الغرفة'],
          ['chat', 'الرسائل'],
          ['me', 'حسابي'],
        ].map(([k, l]) => (
          <TouchableOpacity
            key={k}
            style={styles.navBtn}
            onPress={() => {
              setTab(k);
              if (k === 'room') setMinimized(false);
            }}
          >
            <Text style={[styles.navText, tab === k && styles.navActive]}>{l}</Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* نافذة إنشاء غرفة */}
      <Modal visible={createOpen} transparent animationType="fade">
        <View style={styles.backdrop}>
          <View style={styles.modalCard}>
            <Text style={styles.title}>إنشاء غرفة صوتية</Text>
            <TextInput
              style={[styles.input, { marginTop: 8 }]}
              placeholder="اسم الغرفة..."
              placeholderTextColor="#9c92bc"
              value={newRoomName}
              onChangeText={setNewRoomName}
            />
            <View style={styles.rowGap}>
              <TouchableOpacity style={[styles.goldBtn, { flex: 1 }]} onPress={createRoom}>
                <Text style={styles.goldBtnText}>إنشاء</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.smallBtn, { flex: 1, paddingVertical: 10 }]}
                onPress={() => setCreateOpen(false)}
              >
                <Text style={styles.smallBtnText}>إلغاء</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* باقة الألعاب (5 ألعاب) */}
      <GameHubModal
        visible={gameHubOpen}
        onClose={() => setGameHubOpen(false)}
        balance={balance}
        onSpend={spend}
        onWin={win}
      />

      {/* نافذة إرسال الهدايا + Combo */}
      <GiftModal
        visible={giftModalOpen}
        onClose={() => setGiftModalOpen(false)}
        seats={seats}
        selectedSeatId={selectedSeatId}
        onSelectSeat={setSelectedSeatId}
        balance={balance}
        onSendGift={handleSendGift}
        activeCombo={comboState}
      />
    </SafeAreaView>
  );
}

// ==================== الأنماط ====================
const styles = StyleSheet.create({
  // ---- التطبيق الرئيسي ----
  safe: { flex: 1, backgroundColor: '#0c0716' },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 12,
    backgroundColor: '#160d29',
  },
  brand: { color: '#ffd166', fontWeight: '900', fontSize: 16 },
  rowGap: { flexDirection: 'row', gap: 6, alignItems: 'center' },
  rowBetween: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  pill: {
    backgroundColor: '#29174a',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: '#ffd166',
  },
  pillText: { color: '#ffd166', fontWeight: '800', fontSize: 12 },
  createBtn: {
    backgroundColor: '#9b5de5',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
  },
  createBtnText: { color: '#fff', fontWeight: '800', fontSize: 11 },
  toast: { backgroundColor: '#f15bb5', paddingVertical: 6, alignItems: 'center' },
  toastText: { color: '#fff', fontWeight: '800', fontSize: 12 },
  scroll: { padding: 12, paddingBottom: 32 },
  banner: {
    backgroundColor: '#2a1347',
    borderRadius: 16,
    padding: 14,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: 'rgba(255,209,102,0.35)',
  },
  card: { backgroundColor: '#1a1030', borderRadius: 16, padding: 12, marginBottom: 10 },
  cardRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#1a1030',
    borderRadius: 14,
    padding: 12,
    marginBottom: 8,
  },
  title: { color: '#fff', fontWeight: '800', fontSize: 14 },
  muted: { color: '#b7add4', fontSize: 12 },
  text: { color: '#f3effd', fontSize: 13, marginVertical: 4 },
  gold: { color: '#ffd166', fontWeight: '800', fontSize: 13 },
  input: {
    backgroundColor: '#110921',
    color: '#fff',
    borderRadius: 10,
    padding: 10,
    marginBottom: 8,
    fontSize: 12,
  },
  chip: {
    backgroundColor: '#241542',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
    marginRight: 6,
  },
  chipActive: { backgroundColor: '#ffd166' },
  chipText: { color: '#fff', fontWeight: '800', fontSize: 11 },
  seatsGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 8 },
  seat: {
    width: '23%',
    backgroundColor: '#271747',
    borderRadius: 12,
    paddingVertical: 8,
    alignItems: 'center',
  },
  seatTaken: { borderWidth: 1, borderColor: '#f15bb5' },
  seatIcon: { fontSize: 15 },
  seatText: { color: '#fff', fontSize: 10, marginTop: 2 },
  goldBtn: { backgroundColor: '#ffd166', padding: 10, borderRadius: 10, alignItems: 'center' },
  goldBtnSmall: {
    backgroundColor: '#ffd166',
    paddingHorizontal: 14,
    paddingVertical: 9,
    justifyContent: 'center',
    borderRadius: 10,
  },
  goldBtnText: { color: '#1a0c2e', fontWeight: '900', fontSize: 12 },
  packBtn: {
    backgroundColor: '#9b5de5',
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#ffd166',
  },
  packBtnText: { color: '#fff', fontWeight: '900', fontSize: 12 },
  comboBadge: {
    marginTop: 8,
    backgroundColor: '#3b1348',
    borderRadius: 10,
    padding: 7,
    borderWidth: 1,
    borderColor: '#f15bb5',
  },
  comboBadgeText: { color: '#ffd166', fontWeight: '800', fontSize: 11, textAlign: 'center' },
  smallBtn: {
    backgroundColor: '#9b5de5',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 9,
    alignItems: 'center',
  },
  smallBtnText: { color: '#fff', fontWeight: '800', fontSize: 11 },
  mini: {
    backgroundColor: '#2e1654',
    padding: 9,
    alignItems: 'center',
    borderTopWidth: 1,
    borderTopColor: '#ffd166',
  },
  nav: { flexDirection: 'row', backgroundColor: '#120a24' },
  navBtn: { flex: 1, paddingVertical: 11, alignItems: 'center' },
  navText: { color: '#9c92bc', fontSize: 12, fontWeight: '700' },
  navActive: { color: '#ffd166' },
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.65)',
    justifyContent: 'center',
    padding: 20,
  },
  modalCard: {
    backgroundColor: '#1c1133',
    borderRadius: 18,
    padding: 16,
    borderWidth: 1,
    borderColor: '#ffd166',
  },

  // ---- أنماط مشتركة بين الألعاب ----
  cellBet: { borderWidth: 1.5, borderColor: '#ffd166' },
  cellWin: { backgroundColor: '#2ec4b6' },
  historyRow: { flexDirection: 'row', alignItems: 'center', marginTop: 10, gap: 6 },
  hPill: {
    backgroundColor: '#2b1847',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
    marginRight: 4,
  },
  hText: { color: '#ffd166', fontSize: 10, fontWeight: '700' },
  repeatBtn: {
    backgroundColor: '#f15bb5',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 10,
  },
  repeatText: { color: '#fff', fontWeight: '800', fontSize: 11 },
  chipsRow: { flexDirection: 'row', gap: 4, marginTop: 10 },

  // ---- أنماط لعبة السباق ----
  raceCard: { backgroundColor: '#1a1030', borderRadius: 16, padding: 12, marginBottom: 10 },
  raceStatusBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    backgroundColor: '#2b143b',
    padding: 8,
    borderRadius: 12,
    marginBottom: 10,
  },
  raceStatusText: { color: '#fff', fontSize: 12, fontWeight: '700', flex: 1 },
  raceTimerText: { color: '#ffd166', fontWeight: '900' },
  wheelOuter: {
    alignSelf: 'center',
    width: 308,
    height: 308,
    borderRadius: 154,
    backgroundColor: '#3a1134',
    borderWidth: 5,
    borderColor: '#ffd166',
    position: 'relative',
  },
  slot: {
    position: 'absolute',
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: '#24133d',
    justifyContent: 'center',
    alignItems: 'center',
  },
  slotActive: { backgroundColor: '#ffd166', transform: [{ scale: 1.2 }] },
  innerBoard: {
    position: 'absolute',
    left: 58,
    top: 58,
    width: 192,
    height: 192,
    borderRadius: 96,
    backgroundColor: '#9e2a4b',
    padding: 10,
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    alignContent: 'center',
    overflow: 'hidden',
  },
  cell: {
    width: '48%',
    paddingVertical: 4,
    borderRadius: 6,
    backgroundColor: 'rgba(20,6,22,0.35)',
    marginBottom: 4,
    alignItems: 'center',
  },
  rowCenter: { flexDirection: 'row', alignItems: 'center' },
  cellTop: { color: '#fff', fontWeight: '800', fontSize: 9 },
  cellSub: { color: '#ffe599', fontSize: 8 },

  // ---- أنماط الألعاب الأخرى ----
  otherCard: { backgroundColor: '#1a1030', borderRadius: 16, padding: 12, marginBottom: 10 },
  otherTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  otherStatus: { color: '#fff', fontSize: 12, fontWeight: '700', flex: 1 },
  otherTimer: {
    color: '#ffd166',
    fontWeight: '900',
    backgroundColor: '#2d154a',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
  },
  chefStage: { alignSelf: 'center', position: 'relative', marginVertical: 4 },
  bubble: {
    position: 'absolute',
    backgroundColor: '#361963',
    borderWidth: 1.5,
    borderColor: '#ffd166',
    justifyContent: 'center',
    alignItems: 'center',
  },
  bubbleActive: { backgroundColor: '#ffd166', transform: [{ scale: 1.15 }] },
  bubbleText: { color: '#fff', fontSize: 9, fontWeight: '800' },
  chefCenter: {
    position: 'absolute',
    borderRadius: 18,
    backgroundColor: '#291247',
    borderWidth: 2,
    borderColor: '#f15bb5',
    justifyContent: 'center',
    alignItems: 'center',
  },
  chefTitle: { color: '#ffd166', fontWeight: '900', fontSize: 10 },
  chefSub: { color: '#fff', fontWeight: '800', fontSize: 12 },
  jackpotFrame: {
    backgroundColor: '#8d1b3d',
    borderRadius: 16,
    padding: 10,
    borderWidth: 3,
    borderColor: '#ffd166',
  },
  jackpotBanner: { color: '#ffd166', textAlign: 'center', fontWeight: '900', marginBottom: 8 },
  fruitGrid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', gap: 6 },
  fruitCell: {
    width: '31%',
    backgroundColor: '#3a0e20',
    borderRadius: 12,
    paddingVertical: 10,
    alignItems: 'center',
  },
  fruitCenter: {
    width: '31%',
    backgroundColor: '#1b0918',
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1.5,
    borderColor: '#ffd166',
  },
  centerNum: { color: '#ffd166', fontSize: 18, fontWeight: '900' },
  fruitSub: { color: '#ffe599', fontSize: 10, fontWeight: '800', marginTop: 2 },
  crashBox: { backgroundColor: '#241142', borderRadius: 14, padding: 10 },
  crashGraph: {
    height: 110,
    backgroundColor: '#16092b',
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 8,
    borderWidth: 1,
    borderColor: 'rgba(255,209,102,0.3)',
  },
  crashValue: { color: '#2ec4b6', fontSize: 22, fontWeight: '900', marginTop: 4 },
  slotsFrame: {
    backgroundColor: '#2b1348',
    borderRadius: 14,
    padding: 10,
    borderWidth: 2,
    borderColor: '#ffd166',
  },
  reelsRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    backgroundColor: '#fff',
    borderRadius: 12,
    paddingVertical: 14,
    marginBottom: 8,
  },
  reelBox: { alignItems: 'center' },
  crashOpt: {
    flex: 1,
    backgroundColor: '#361b5e',
    paddingVertical: 8,
    borderRadius: 10,
    alignItems: 'center',
  },
  whiteBold: { color: '#fff', fontWeight: '800', fontSize: 11 },

  // ---- أنماط GameHubModal ----
  hubBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.72)',
    justifyContent: 'flex-end',
  },
  hubSheet: {
    maxHeight: '90%',
    backgroundColor: '#140b26',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    borderTopWidth: 2,
    borderColor: '#ffd166',
    paddingBottom: 14,
  },
  hubHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 12,
    backgroundColor: '#1f113b',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
  },
  hubBackBtn: {
    backgroundColor: '#351d61',
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 999,
  },
  hubBackText: { color: '#ffd166', fontWeight: '800', fontSize: 11 },
  hubTitle: { color: '#fff', fontWeight: '900', fontSize: 14 },
  hubBalancePill: {
    backgroundColor: '#2c174f',
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: '#ffd166',
  },
  hubBalanceText: { color: '#ffd166', fontWeight: '800', fontSize: 11 },
  hubCloseText: { color: '#fff', fontSize: 18, fontWeight: '800', paddingHorizontal: 4 },
  hubScroll: { padding: 12, paddingBottom: 24 },
  packGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    gap: 10,
  },
  gameTile: {
    width: '48%',
    backgroundColor: '#231342',
    borderRadius: 18,
    paddingVertical: 18,
    paddingHorizontal: 10,
    alignItems: 'center',
    borderWidth: 1.5,
    borderColor: 'rgba(255,209,102,0.35)',
  },
  tileIcon: { fontSize: 32, marginBottom: 6 },
  tileName: { color: '#fff', fontWeight: '900', fontSize: 13, textAlign: 'center' },
  tileBadge: {
    color: '#ffd166',
    fontSize: 10,
    fontWeight: '800',
    marginTop: 4,
    backgroundColor: '#341b61',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 999,
  },

  // ---- أنماط GiftModal ----
  giftBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.68)',
    justifyContent: 'flex-end',
  },
  giftSheet: {
    backgroundColor: '#190f2e',
    borderTopLeftRadius: 22,
    borderTopRightRadius: 22,
    padding: 16,
    borderTopWidth: 2,
    borderColor: '#ffd166',
  },
  giftTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  giftTitle: { color: '#ffd166', fontWeight: '900', fontSize: 15 },
  giftCloseText: { color: '#fff', fontSize: 18, fontWeight: '800' },
  giftSubLabel: { color: '#d8d0f2', fontSize: 12, fontWeight: '700', marginTop: 8, marginBottom: 6 },
  giftSeatsRow: { flexDirection: 'row', justifyContent: 'space-between', gap: 4 },
  giftSeatChip: {
    flex: 1,
    backgroundColor: '#281647',
    paddingVertical: 8,
    borderRadius: 10,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.12)',
  },
  giftSeatChipActive: { backgroundColor: '#f15bb5', borderColor: '#ffd166' },
  giftSeatChipText: { color: '#fff', fontWeight: '800', fontSize: 12 },
  darkText: { color: '#1a0c2e' },
  giftGiftsGrid: { flexDirection: 'row', gap: 8 },
  giftCard: {
    flex: 1,
    backgroundColor: '#24133d',
    borderRadius: 14,
    padding: 10,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
  },
  giftCardActive: { borderColor: '#ffd166', backgroundColor: '#351b5c' },
  giftName: { color: '#fff', fontWeight: '800', fontSize: 12, marginTop: 4 },
  giftCost: { color: '#ffe599', fontSize: 10, marginTop: 2 },
  giftComboRow: { flexDirection: 'row', gap: 6 },
  giftComboChip: {
    flex: 1,
    backgroundColor: '#281647',
    paddingVertical: 7,
    borderRadius: 999,
    alignItems: 'center',
  },
  giftComboChipActive: { backgroundColor: '#ffd166' },
  giftComboText: { color: '#fff', fontWeight: '900', fontSize: 12 },
  liveComboBox: {
    backgroundColor: '#3b1348',
    borderRadius: 12,
    padding: 8,
    marginTop: 10,
    borderWidth: 1,
    borderColor: '#f15bb5',
  },
  liveComboText: { color: '#ffd166', fontWeight: '800', fontSize: 12, textAlign: 'center' },
  giftFooterRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 14,
    gap: 10,
  },
  giftMuted: { color: '#b7add4', fontSize: 11 },
  giftTotalText: { color: '#fff', fontWeight: '800', fontSize: 12, marginTop: 2 },
  giftSendBtn: {
    backgroundColor: '#ffd166',
    paddingHorizontal: 22,
    paddingVertical: 12,
    borderRadius: 14,
  },
  giftSendBtnDisabled: { opacity: 0.4 },
  giftSendBtnText: { color: '#1a0c2e', fontWeight: '900', fontSize: 13 },
});
