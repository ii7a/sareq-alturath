// ===== أصوات اللعبة: كلها بالكود (Web Audio)، بدون ملفات صوت وبدون تحميل =====
// - ما يشتغل أي صوت قبل أول ضغطة زر من اللاعب (المتصفح يمنع الصوت قبلها أصلاً)
// - M يكتم ويرجّع كل الأصوات (الزر مربوط في game.js)
// - أي خطأ في الصوت ينبلع هنا: اللعبة تكمل عادي بدون صوت
// - خفيف: مصدر "تشويش" واحد ينحسب مرة وحدة، والأصوات القصيرة نغمات تنشال لحالها بعد ما تخلص
//
// game.js يناديها كذا: SFX.step()، SFX.talk()، SFX.fire(true)...

const SFX = (() => {
    const VOLUME = 0.5;          // الصوت العام (منخفض ومريح)
    let ctx    = null;           // AudioContext — ينصنع بعد أول ضغطة زر
    let master = null;           // كل الأصوات تمر منه (الكتم = صفر)
    let noise  = null;           // ثانية "تشويش" أبيض: للخطوات والنار والتحمير والطراطيع
    let muted  = false;
    let failed = false;          // صار خطأ؟ نوقف الصوت كله، واللعبة تكمل

    // يشغّل أي دالة صوت بأمان: لو ما فيه صوت أو صار خطأ، ما يصير شي
    function safe(fn) {
        return (...args) => {
            if (!ctx || failed) return;
            try { fn(...args); } catch (e) { failed = true; stopAll(); }
        };
    }

    // ===== البداية: أول ضغطة زر =====
    function unlock() {
        if (failed) return;
        // لو الصوت موجود بس موقوف (Safari يوقفه أحياناً) نرجّعه مع كل ضغطة
        if (ctx) {
            try { if (ctx.state === 'suspended') ctx.resume(); } catch (e) { /* نكمل بدون صوت */ }
            return;
        }
        try {
            const AC = window.AudioContext || window.webkitAudioContext;
            if (!AC) { failed = true; return; }
            ctx    = new AC();
            master = ctx.createGain();
            master.gain.value = muted ? 0 : VOLUME;
            master.connect(ctx.destination);

            noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
            const d = noise.getChannelData(0);
            for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;

            if (ctx.state === 'suspended') ctx.resume();
            startMusic();
        } catch (e) {
            failed = true;
        }
    }
    // زر أو نقرة أو لمسة (Safari ما يشغّل الصوت إلا بعد تفاعل من اللاعب). webkitAudioContext فوق لـ Safari القديم
    window.addEventListener('keydown', unlock);
    window.addEventListener('pointerdown', unlock);
    window.addEventListener('touchstart', unlock);

    // ===== أدوات =====
    // نغمة وحدة: موجة بتردد freq، تبدأ بعد delay ثانية، وتطول dur، وتطلع وتنزل بنعومة
    function tone(freq, dur, { type = 'triangle', gain = 0.1, delay = 0, slideTo = null, out = master } = {}) {
        const t   = ctx.currentTime + delay;
        const osc = ctx.createOscillator();
        const g   = ctx.createGain();
        osc.type = type;
        osc.frequency.setValueAtTime(freq, t);
        if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
        g.gain.setValueAtTime(0.0001, t);
        g.gain.exponentialRampToValueAtTime(gain, t + 0.015);
        g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
        osc.connect(g).connect(out);
        osc.start(t);
        osc.stop(t + dur + 0.05);
    }

    // دفعة تشويش قصيرة من خلال فلتر (filter: 'lowpass' أو 'highpass' أو 'bandpass')
    function burst(dur, { filter = 'lowpass', freq = 1000, freqTo = null, gain = 0.1, delay = 0, out = master } = {}) {
        const t   = ctx.currentTime + delay;
        const src = ctx.createBufferSource();
        src.buffer = noise;
        const f = ctx.createBiquadFilter();
        f.type = filter;
        f.frequency.setValueAtTime(freq, t);
        if (freqTo) f.frequency.exponentialRampToValueAtTime(freqTo, t + dur);
        const g = ctx.createGain();
        g.gain.setValueAtTime(gain, t);
        g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
        src.connect(f).connect(g).connect(out);
        src.start(t, Math.random() * 0.5);
        src.stop(t + dur + 0.05);
    }

    // صوت مستمر (تشويش يتكرر) من خلال فلتر، ومستواه يتغيّر بهدوء — للنار والتحمير
    function loop(filter, freq, q = 1) {
        const src = ctx.createBufferSource();
        src.buffer = noise;
        src.loop = true;
        const f = ctx.createBiquadFilter();
        f.type = filter;
        f.frequency.value = freq;
        f.Q.value = q;
        const g = ctx.createGain();
        g.gain.value = 0;
        src.connect(f).connect(g).connect(master);
        src.start();
        return { src, g };
    }
    function setLevel(node, level) {
        node.g.gain.setTargetAtTime(level, ctx.currentTime, 0.08);
    }

    // ===== ١. خطوات المشي =====
    const step = safe(() => {
        burst(0.05, { filter: 'lowpass', freq: 700, freqTo: 200, gain: 0.12 });
    });

    // ===== ٢. التفاعل =====
    const talk = safe(() => {                       // ينفتح حوار
        tone(587, 0.08, { gain: 0.06 });
        tone(784, 0.1,  { gain: 0.05, delay: 0.06 });
    });
    const pick = safe(() => {                       // ياخذ غرض
        dipMusic();
        tone(523, 0.08, { gain: 0.07 });
        tone(784, 0.14, { gain: 0.07, delay: 0.07 });
    });
    const ingredient = safe(() => {                 // ياخذ مكوّن
        dipMusic();
        [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.18, { gain: 0.06, delay: i * 0.08 }));
    });

    // ===== ٣. الطبخ =====
    // النار: هدير منخفض مستمر + طقطقة خفيفة بين وقت وثاني
    let fireNode = null, crackle = null, fireLevel = 1;
    const fire = safe((on) => {
        if (on) {
            if (!fireNode) fireNode = loop('lowpass', 350, 0.7);
            fireLevel = 1;
            setLevel(fireNode, 0.07);
            if (!crackle) {
                crackle = setInterval(safe(() => {
                    if (Math.random() < 0.35 * fireLevel) {
                        burst(0.02, { filter: 'highpass', freq: 2500, gain: 0.04 * fireLevel });
                    }
                }), 110);
            }
        } else {
            if (fireNode) setLevel(fireNode, 0);
            clearInterval(crackle);
            crackle = null;
        }
    });
    // حجم النار (من 0 إلى 1) — في خطوة "خفّف النار" الصوت يهدا مع النار
    const fireSize = safe((size) => {
        if (!fireNode || !crackle) return;
        if (Math.abs(size - fireLevel) < 0.03) return;   // تتنادى كل فريم: نغيّر بس لو تغيّر فعلاً
        fireLevel = size;
        setLevel(fireNode, 0.02 + 0.05 * size);
    });

    // التحمير (الشحم والتقليب): تشويش حاد خفيف. level من 0 (ساكت) إلى 1
    let sizzleNode = null, sizzleLevel = 0;
    const sizzle = safe((level) => {
        if (Math.abs(level - sizzleLevel) < 0.03) return;   // تتنادى كل فريم: نغيّر بس لو تغيّر فعلاً
        sizzleLevel = level;
        if (!sizzleNode) sizzleNode = loop('highpass', 3000, 0.5);
        setLevel(sizzleNode, 0.04 * level);
    });

    // ===== ٤. النجاح والغلط =====
    const success = safe(() => {
        dipMusic();
        tone(659, 0.12, { gain: 0.08 });
        tone(880, 0.22, { gain: 0.08, delay: 0.1 });
    });
    const fail = safe(() => {
        dipMusic();
        tone(330, 0.16, { gain: 0.07, slideTo: 300 });
        tone(262, 0.28, { gain: 0.07, delay: 0.14, slideTo: 230 });
    });

    // ===== ٥. الموسيقى: لحن هادي بسيط، يتكرر بصوت منخفض =====
    // صوت دافي: موجة مثلثية من خلال فلتر يقص الحدّة. والباص موجة ناعمة (sine)
    const BEAT = 60 / 80;                          // ٨٠ نبضة في الدقيقة
    // [النغمة، كم نبضة] — 0 = سكتة
    const N = { D4: 294, E4: 330, F4: 349, G4: 392, A4: 440, C5: 523, D5: 587, A3: 220, D3: 147, C3: 131, G3: 196 };
    const MELODY = [
        ['A4', 1], ['G4', 0.5], ['F4', 0.5], ['G4', 1], ['A4', 1],
        ['D5', 1.5], ['C5', 0.5], ['A4', 2],
        ['G4', 1], ['F4', 0.5], ['E4', 0.5], ['F4', 1], ['G4', 1],
        ['A4', 1.5], ['G4', 0.5], ['D4', 2],
    ];
    const BASS = [['D3', 4], ['C3', 4], ['G3', 4], ['D3', 4]];   // نفس طول اللحن (١٦ نبضة)
    let musicBus = null, musicTimer = null, nextBar = 0;

    // ===== مستوى الموسيقى =====
    // دايماً أخف من كل المؤثرات بوضوح. ٣ مستويات:
    //   عادي (المشي)، وهادي (وقت الحوار والطبخ كله)، ونزلة لحظة (مع صوت تفاعل: غرض، مكوّن، نجاح، غلط)
    // تنزل بسرعة، وترجع بالتدريج
    const MUSIC_NORMAL = 0.3, MUSIC_QUIET = 0.08, MUSIC_DIP = 0.06;
    let musicQuietOn = false, musicDipping = false, dipTimer = null, musicNow = MUSIC_NORMAL;
    function applyMusicLevel() {
        if (!musicBus) return;
        const target = musicDipping ? MUSIC_DIP : musicQuietOn ? MUSIC_QUIET : MUSIC_NORMAL;
        const goingDown = target < musicNow;
        musicNow = target;
        musicBus.gain.cancelScheduledValues(ctx.currentTime);
        musicBus.gain.setTargetAtTime(target, ctx.currentTime, goingDown ? 0.08 : 0.6);
    }
    // game.js يناديها كل فريم: true وقت الحوار أو الطبخ. تتغيّر بس لو تغيّرت الحالة
    const musicQuiet = safe((quiet) => {
        if (quiet === musicQuietOn) return;
        musicQuietOn = quiet;
        applyMusicLevel();
    });
    // نزلة لحظة مع صوت تفاعل، وبعدها ترجع
    function dipMusic() {
        musicDipping = true;
        applyMusicLevel();
        clearTimeout(dipTimer);
        dipTimer = setTimeout(safe(() => { musicDipping = false; applyMusicLevel(); }), 700);
    }

    function playLine(line, start, voice) {
        let t = start;
        for (const [n, beats] of line) {
            const dur = beats * BEAT;
            if (n) voice(N[n], t - ctx.currentTime, dur);
            t += dur;
        }
        return t;
    }
    function startMusic() {
        musicBus = ctx.createGain();
        musicBus.gain.value = musicNow;
        const warm = ctx.createBiquadFilter();
        warm.type = 'lowpass';
        warm.frequency.value = 1400;
        musicBus.connect(warm).connect(master);

        nextBar = ctx.currentTime + 0.3;
        // نجدول اللحن قبل ما يوصل بشوي (كل نص ثانية نشيك)
        musicTimer = setInterval(safe(() => {
            if (ctx.currentTime < nextBar - 1) return;
            playLine(MELODY, nextBar, (f, d, dur) =>
                tone(f, dur * 0.95, { type: 'triangle', gain: 0.07, delay: d, out: musicBus }));
            nextBar = playLine(BASS, nextBar, (f, d, dur) =>
                tone(f, dur * 0.9, { type: 'sine', gain: 0.08, delay: d, out: musicBus }));
        }), 500);
    }

    // ===== ٦. النهاية =====
    // الطراطيع (مبني على مقاطع طراطيع حقيقية): الطرطيعة تطلع بصمت، وكل الصوت لحظة الانفجار (explode):
    //   - بوم عميق (أعلى جزء): تشويش من فلتر lowpass بين ١٥٠ و٤٠٠ هيرتز، يبدأ قوي فجأة ويخف خلال ٠.٣-٠.٦ ثانية
    //   - رجّة منخفضة في آخر البوم
    //   - طاخ قصيرة (٠.٠٥ ثانية) أخف من البوم بكثير: بداية واضحة للانفجار
    //   - طقطقة شرر بترددات وسط (١٥٠٠-٤٠٠٠)، أخف من البوم، ثانية تقريباً
    // كل بوم يختلف شوي (العمق والقوة والطول) عشان ما يتكرر نفس الصوت
    // الطراطيع كثيرة وتنفجر مع بعض: كلها تمر من مسار واحد فيه ضاغط (compressor) يهدّي الصوت لو اجتمعت كثير
    let fwBus = null;
    function fireworkBus() {
        if (!fwBus) {
            const comp = ctx.createDynamicsCompressor();
            comp.threshold.value = -30;
            comp.ratio.value = 6;
            fwBus = ctx.createGain();
            fwBus.gain.value = 0.7;
            fwBus.connect(comp).connect(master);
        }
        return fwBus;
    }

    const explode = safe(() => {
        const out = fireworkBus();
        const t   = ctx.currentTime;
        // كل طرطيعة تختلف شوي
        const depth    = 250 + Math.random() * 150;      // من وين يبدأ الفلتر (٢٥٠-٤٠٠): أقل = أعمق
        const strength = 0.7 + Math.random() * 0.3;      // القوة
        const boomDur  = 0.3 + Math.random() * 0.3;      // كم يطول (٠.٣-٠.٦ ثانية)

        // البوم: يبدأ قوي فجأة، والفلتر ينزل من depth لـ 150، ويخف خلال boomDur
        burst(boomDur, { filter: 'lowpass', freq: depth, freqTo: 150, gain: 0.45 * strength, out });

        // الرجّة المنخفضة في آخر البوم: تشويش منخفض جداً يعلى شوي ويخف
        const src = ctx.createBufferSource();
        src.buffer = noise;
        const lp = ctx.createBiquadFilter();
        lp.type = 'lowpass';
        lp.frequency.value = 90;
        const g = ctx.createGain();
        const peak = t + boomDur * 0.6, end = t + boomDur + 0.35;
        g.gain.setValueAtTime(0.0001, t);
        g.gain.exponentialRampToValueAtTime(0.18 * strength, peak);
        g.gain.exponentialRampToValueAtTime(0.0001, end);
        src.connect(lp).connect(g).connect(out);
        src.start(t, Math.random() * 0.5);
        src.stop(end + 0.05);

        // الطاخ: قصيرة (٠.٠٥) وأخف من البوم بكثير — بداية واضحة
        burst(0.05, { filter: 'highpass', freq: 1500, gain: 0.03 * strength, out });

        // طقطقة الشرر: فرقعات صغيرة عشوائية بترددات وسط، خلال ثانية تقريباً، تخف مع الوقت
        const n = 10 + Math.floor(Math.random() * 6);
        for (let k = 0; k < n; k++) {
            const d = 0.12 + Math.random() * 0.9;
            burst(0.012 + Math.random() * 0.015, {
                filter: 'bandpass', freq: 1500 + Math.random() * 2500,
                gain: 0.03 * (1 - d / 1.2), delay: d, out,
            });
        }
    });
    const joy = safe(() => {                        // نغمة فرح مع شاشة النهاية
        [523, 659, 784, 1047, 784, 1047].forEach((f, i) =>
            tone(f, i < 5 ? 0.18 : 0.6, { gain: 0.08, delay: i * 0.13 }));
    });

    // ===== الكتم =====
    function toggleMute() {
        muted = !muted;
        if (ctx && master && !failed) {
            try { master.gain.setTargetAtTime(muted ? 0 : VOLUME, ctx.currentTime, 0.05); } catch (e) { /* ولا شي */ }
        }
        return muted;
    }

    function stopAll() {
        try { clearInterval(musicTimer); clearInterval(crackle); if (ctx) ctx.close(); } catch (e) { /* ولا شي */ }
    }

    // للتجربة: وش حالة الصوت (شغال؟ مكتوم؟ صار خطأ؟)
    function state() {
        return {
            started: !!ctx, running: !!ctx && ctx.state === 'running', muted, failed,
            music: musicBus ? +musicBus.gain.value.toFixed(3) : null,   // مستوى الموسيقى الحين
        };
    }

    return { step, talk, pick, ingredient, fire, fireSize, sizzle, success, fail, explode, joy, musicQuiet, toggleMute, state };
})();
