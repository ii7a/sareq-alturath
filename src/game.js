// ألوان نقش جدران جازان (من CLAUDE.md)
const COLORS = {
    red:     0xC0272D,  // أحمر النقش
    blue:    0x2346A8,  // أزرق النقش
    yellow:  0xE3B02A,  // أصفر النقش
    green:   0x1F7A45,  // أخضر النقش
    plaster: 0xF3EEE6,  // أبيض الجص
    palm:    0xC49A62,  // خوص
    black:   0x1B1B1B,  // أسود الخط
    gray:    0x9A9A9A,  // رمادي الناسخ
};

// كل مكون ينجمع = مجموعة جديدة تاخذ لونها الكامل (النقش والموجة لنهاية الطبخ):
//   مجموعة ٠ (أول مكون):  السما والأرض
//   مجموعة ١ (الثاني):    الأبواب والشبابيك
//   مجموعة ٢ (الثالث):    السوق (المظلة والطاولة) والنار والحطب
//   مجموعة ٣ (الرابع):    لوحات المحلات وحواف البيوت بلون نقش خفيف
const NAQSH = [COLORS.red, COLORS.blue, COLORS.yellow, COLORS.green];

// لون نقش خفيف: أبيض الجص مخلوط بلون النقش
function lightNaqsh(i) {
    return mixColor(COLORS.plaster, NAQSH[i % 4], 0.45);
}

// ===== البكسل =====
// كل بكسل رسم = PX بكسل على الشاشة. كل الرسم بالبكسل يمر من px()
const PX = 3;

// يرسم مستطيل بوحدة بكسل رسم: px(g, لون, x, y, عرض, ارتفاع)
function px(g, color, x, y, w, h) {
    g.fillStyle(color);
    g.fillRect(x * PX, y * PX, w * PX, h * PX);
}

// مثلث بكسل بخط أسود: x = طرفه اليسار، base = صف القاعدة. عرض 7، ارتفاع 4
//   ...#...
//   ..#c#..
//   .#ccc#.
//   #ccccc#
function pixelTriangle(g, x, base, color) {
    for (let r = 0; r < 4; r++) {          // r = 0 القاعدة، 3 الرأس
        const half = 3 - r;
        const y    = base - r;
        px(g, COLORS.black, x + 3 - half, y, half * 2 + 1, 1);
        if (half >= 1) px(g, color, x + 4 - half, y, half * 2 - 1, 1);
    }
}

// معيّن ◆ بكسل بخط أسود: (cx, cy) = نصه. عرض 7، ارتفاع 7
function pixelDiamond(g, cx, cy, color) {
    for (let dy = -3; dy <= 3; dy++) {
        const half = 3 - Math.abs(dy);
        px(g, COLORS.black, cx - half, cy + dy, half * 2 + 1, 1);
        if (half >= 1) px(g, color, cx - half + 1, cy + dy, half * 2 - 1, 1);
    }
}

// يرسم رسمة بكسل من سطور نص: كل حرف = بكسل، والنقطة '.' = فاضي
// pal: { حرف: لون }. (ox, oy) = زاوية الرسمة الفوق يسار بوحدة بكسل رسم
// يدمج البكسلات المتتالية بنفس اللون في مستطيل واحد (أخف على الجهاز)
function drawSprite(g, rows, ox, oy, pal) {
    rows.forEach((row, y) => {
        let x = 0;
        while (x < row.length) {
            const ch = row[x];
            let run = 1;
            while (x + run < row.length && row[x + run] === ch) run++;
            if (ch !== '.') px(g, pal[ch], ox + x, oy + y, run, 1);
            x += run;
        }
    });
}

// الأغراض الأربعة بالبكسل (K = أسود الخط)
const ITEM_SPRITES = {
    // كيس هيل: كيس خوص مربوط، وفيه حبات هيل خضرا
    cardamom: {
        rows: [
            '...KKK...',
            '..KtttK..',
            '...KtK...',
            '..KsssK..',
            '.KsssssK.',
            'KssdsssK.',
            'KsssssdsK',
            'KsdsssssK',
            '.KsssssK.',
            '..KKKKK..',
        ],
        pal: { K: 0x1B1B1B, s: 0xC49A62, t: 0x8e5e36, d: 0x7c9a4a },
    },
    // سكين: نصل فضي للجهة اليسار ومقبض خشب
    knife: {
        rows: [
            '..KKKKKKKK.....',
            '.KllllllllKKKKK',
            'KlllllllllKhhhK',
            '.KKKKKKKKKKKKKK',
        ],
        pal: { K: 0x1B1B1B, l: 0xd8d8d8, h: 0x7a4e2d },
    },
    // حبل ملفوف: لفات بلونين
    rope: {
        rows: [
            '..KKKKKKK..',
            '.KrRrRrRrK.',
            'KrRKKKKKRrK',
            'KRrK...KrRK',
            'KrRKKKKKRrK',
            '.KRrRrRrRK.',
            '..KKKKKKK..',
        ],
        pal: { K: 0x1B1B1B, r: 0xC49A62, R: 0xa07a48 },
    },
    // جمرة: حجر مدوّر قلبه أحمر وبرتقالي وأصفر
    ember: {
        rows: [
            '..KKK..',
            '.KoyoK.',
            'KorrroK',
            'KrroyrK',
            '.KrrrK.',
            '..KKK..',
        ],
        pal: { K: 0x1B1B1B, o: 0xe36b2a, y: 0xE3B02A, r: 0xC0272D },
    },
};

// ===== الناس بالبكسل =====
// كل رسمة تطالع يمين (البطل يلتفت يسار بـ flipX). ارتفاع أهل القرية 17 بكسل رسم (51 شاشة)
// = أقصر شوي من إطار الباب (18). البطل أطول: 22 (66 شاشة)، وأعرض: 9 بدل 8. K = أسود الخط، S = بشرة (من المرجع)
// لبس أهل القرية جيزاني تراثي من مراجع للإلهام بس — ينتظر مراجعة من أحد من جازان (CLAUDE.md)
const SKIN = 0xc68a5a;
const PEOPLE = {
    // البطل: شاب عمره ١٦ تقريباً — أطول وأعرض من أهل القرية (22×9 بكسل رسم، هم 17×8)
    // ثوب أبيض وشماغ أحمر وأبيض وعقال أسود — ٣ رسمات: وقوف ومشي ١ ومشي ٢ (القفز = مشي ١)
    hero: {
        body: [
            '..KKKKK..',
            '.KKKKKKK.',     // العقال
            'KRWRWRWRK',     // الشماغ
            'KWSSSSSWK',
            'KRSSSKSRK',     // العين
            'KWSSSSSWK',
            'KRWSSSWRK',     // الحنك، والشماغ نازل على جنبه
            'KRWWWWWRK',     // طرف الشماغ على الكتف
            'KWWWWWWWK',     // الثوب
            'KWWWWWWWK',
            'KWWWWWWWK',
            'KWWWWWSWK',     // اليد
            'KWWWWWWWK',
            'KWWWWWWWK',
            'KWWWWWWWK',
            'KWWWWWWWK',
            'KWWWWWWWK',
            'KWWWWWWWK',
            'KWWWWWWWK',
            'KWWWWWWWK',
            'KKKKKKKKK',
        ],
        feet: { stand: '.KK...KK.', walk1: 'KK.....KK', walk2: '...KKK...' },
        pal: { K: 0x1B1B1B, W: 0xffffff, R: 0xC0272D, S: SKIN },
    },
    // ===== أهل القرية: لبس جيزاني تراثي (من مراجع للإلهام بس — ينتظر مراجعة من أحد من جازان) =====
    // الرجال: فوطة (إزار) من الوسط لين تحت وفي آخرها خطوط (أحمر، ثم أخضر وأصفر)، وفوقها قميص،
    // وعلى الوسط حزام أصفر (Y). نفس الطول والحجم زي قبل
    // العطار: قميص أبيض، فوطة بيضاء، طوق ورد على راسه، وبيده كيس أخضر صغير
    attar: {
        rows: [
            '.RYGRYG.',     // طوق الورد
            '.KHHHHK.',     // الشعر
            '.KSSSSK.',
            '.KSSKSK.',
            '.KSSSSK.',
            '..KSSK..',
            '.KWWWWK.',     // القميص
            'KWWWWWWK',
            'KWWWWWWK',
            'KWWWWSWK',
            'KYYKKKKK',     // الحزام + راس الكيس
            'KWWKgggK',     // الفوطة + الكيس
            'KWWKgdgK',
            'KWWKKKKK',
            'KRRRRRRK',     // خطوط آخر الفوطة
            'KGYGYGYK',
            '.KK..KK.',
        ],
        pal: { K: 0x1B1B1B, H: 0x2a2a2a, S: SKIN, W: 0xF3EEE6, Y: 0xE3B02A, R: 0xC0272D,
               G: 0x1F7A45, g: 0x1F7A45, d: 0xE3B02A },
    },
    // الجزار: قميص بني غامق، فوطة بيضاء، وفوقها المريلة الزرقا
    butcher: {
        rows: [
            '..KKKK..',
            '.KHHHHK.',
            '.KSSSSK.',
            '.KSSKSK.',
            '.KSSSSK.',
            '..KSSK..',
            '.KBAABK.',     // القميص البني وحمّالات المريلة
            'KBBAABBK',
            'KBAAAABK',
            'KBAAAASK',
            'KYAAAAYK',     // الحزام يبان على الجنبين
            'KWAAAAWK',     // الفوطة تحت المريلة
            'KWAAAAWK',
            'KWAAAAWK',
            'KRRRRRRK',
            'KGYGYGYK',
            '.KK..KK.',
        ],
        pal: { K: 0x1B1B1B, H: 0x2a2a2a, S: SKIN, B: 0x5a3a24, A: 0x2346A8, W: 0xF3EEE6,
               Y: 0xE3B02A, R: 0xC0272D, G: 0x1F7A45 },
    },
    // الخبّازة: فستان أخضر طويل، وعلى صدره وأطرافه تطريز أصفر وبرتقالي، وغطاء راس
    baker: {
        rows: [
            '..KKKK..',
            '.KVVVVK.',
            'KVSSSSVK',
            'KVSSKSVK',
            'KVSSSSVK',
            'KVVSSVVK',
            'KDYOOYDK',     // تطريز الصدر
            'KDDYYDDK',
            'KDDDDDDK',
            'KODDDDSK',     // طرف الكم
            'KDDDDDDK',
            'KDDDDDDK',
            'KDDDDDDK',
            'KDDDDDDK',
            'KYOYOYOK',     // تطريز آخر الفستان
            'KOYOYOYK',
            'KKKKKKKK',
        ],
        pal: { K: 0x1B1B1B, V: 0x155c33, S: SKIN, D: 0x1F7A45, Y: 0xE3B02A, O: 0xe36b2a },
    },
    // رجال الحطب: رجلين
    //   اليسار: قميص غامق وحمائل حمرا متقاطعة على الصدر، وفوطة مقلّمة رمادي وأبيض، وشايل حزمة حطب
    //   اليمين: قميص أبيض وعمامة حمرا وبيضاء
    woodcutter: {
        rows: [
            '..KKKK......KKKK...',
            '.KHHHHK....KRWRWK..',
            '.KSSSSK....KWRWRWK.',
            '.KSSKSK.....KSSKSK.',
            '.KSSSSKKKK..KSSSSK.',
            '..KSSKLLLK...KSSK..',
            '.KRDRKLLEK..KWWWWK.',
            'KRDDDRKKKK.KWWWWWWK',
            'KDRDRSDK...KWWWWWWK',
            'KDDRDDDK...KWWWWSWK',
            'KYYYYYYK...KYYYYYYK',
            'KWgWgWgK...KWWWWWWK',
            'KWgWgWgK...KWWWWWWK',
            'KWgWgWgK...KWWWWWWK',
            'KRRRRRRK...KRRRRRRK',
            'KGYGYGYK...KGYGYGYK',
            '.KK..KK.....KK..KK.',
        ],
        pal: { K: 0x1B1B1B, H: 0x2a2a2a, S: SKIN, D: 0x3a3a4a, R: 0xC0272D, W: 0xF3EEE6,
               g: 0x9A9A9A, Y: 0xE3B02A, G: 0x1F7A45, L: 0x8e5e36, E: 0xC49A62 },
    },
    // الجدة: فستان أسود طويل في آخره خطوط حمرا وبيضاء، وغطاء راس أسود، والعصا. أقصر شوي
    grandma: {
        rows: [
            '..KKKK....',
            '.KVVVVK...',
            'KVSSSSVK..',
            'KVSSKSVK..',
            'KVSSSSVK..',
            'KVVSSVVK..',
            'KVVVVVVK..',
            'KVVVVVVKK.',
            'KVVVVVVSC.',     // اليد ماسكة العصا
            'KVVVVVVKC.',
            'KVVVVVVKC.',
            'KVVVVVVKC.',
            'KRRRRRRKC.',     // خطوط آخر الفستان
            'KWWWWWWKC.',
            'KRRRRRRKC.',
            'KKKKKKKKC.',
        ],
        pal: { K: 0x1B1B1B, V: 0x333333, S: SKIN, R: 0xC0272D, W: 0xF3EEE6, C: 0x7a4e2d },
    },

    // ===== أهل مدخل القرية (مشهد البداية) — بدون مهمات =====
    // الشيخ: جاكيت أبيض فوق القميص، فوطة بيضاء طرفها أخضر، عمامة حمرا وبيضاء، لحية بيضاء، وعصا
    elder: {
        rows: [
            '.KRWRWK...',     // العمامة
            'KWRWRWRK..',
            '.KSSSSK...',
            '.KSSKSK...',
            '.KBBBBK...',     // اللحية البيضا
            '..KBBK....',
            '.KJCCJK...',     // الجاكيت مفتوح، والقميص يبان بالنص
            'KJJCCJJKK.',
            'KJJCCJJSA.',     // اليد ماسكة العصا
            'KJJCCJJKA.',
            'KYYYYYYKA.',     // الحزام
            'KWWWWWWKA.',     // الفوطة
            'KWWWWWWKA.',
            'KWWWWWWKA.',
            'KWWWWWWKA.',
            'KGGGGGGKA.',     // طرفها الأخضر
            '.KK..KK.A.',
        ],
        pal: { K: 0x1B1B1B, R: 0xC0272D, W: 0xF3EEE6, S: SKIN, B: 0xdedede, J: 0xffffff,
               C: 0x9fb0c0, Y: 0xE3B02A, G: 0x1F7A45, A: 0x7a4e2d },
    },
    // المرأة: عباية سوداء فوق تنورة مقلّمة زرقا، وعلى راسها قبعة خوص عريضة
    woman: {
        rows: [
            '..KKKK..',
            '.KTTTTK.',     // قبعة الخوص
            'KTTTTTTK',     // حافتها العريضة
            'KASSSSAK',
            'KASSKSAK',
            'KAASSAAK',
            'KAAAAAAK',     // العباية
            'KAAAAAAK',
            'KAAAAAAK',
            'KAAAAASK',
            'KAAAAAAK',
            'KAbBbBAK',     // التنورة المقلّمة تبان من فتحة العباية
            'KABbBbAK',
            'KAbBbBAK',
            'KABbBbAK',
            'KAbBbBAK',
            'KKKKKKKK',
        ],
        pal: { K: 0x1B1B1B, T: 0xC49A62, S: SKIN, A: 0x2e2e2e, B: 0x2346A8, b: 0x7fa7c9 },
    },
    // الشاب: قميص أبيض، فوطة بيضاء، وطوق ورد على راسه
    youth: {
        rows: [
            '.RYGRYG.',      // طوق الورد
            '.KHHHHK.',
            '.KHSSSK.',
            '.KSSKSK.',
            '.KSSSSK.',
            '..KSSK..',
            '.KWWWWK.',
            'KWWWWWWK',
            'KWWWWWWK',
            'KWWWWSWK',
            'KYYYYYYK',      // الحزام
            'KWWWWWWK',      // الفوطة
            'KWWWWWWK',
            'KWWWWWWK',
            'KRRRRRRK',
            'KGYGYGYK',
            '.KK..KK.',
        ],
        pal: { K: 0x1B1B1B, H: 0x2a2a2a, S: SKIN, W: 0xF3EEE6, Y: 0xE3B02A, R: 0xC0272D, G: 0x1F7A45 },
    },
};

// أهل مدخل القرية: مجموعة وحدة، كلامهم مشهد البداية والنهاية بس (بدون مهمات)
const ENTRANCE_KEYS = ['elder', 'woman', 'youth'];
// بعد الطبخ: كل أهل القرية (غير الجدة) يتجمعون عند المدخل، والكلام مع أي واحد منهم = share_scene
const GATHER_KEYS = [...ENTRANCE_KEYS, 'attar', 'butcher', 'baker', 'woodcutter'];

// ===== الجبل القصير (آخر القرية يمين) =====
// جبل واحد متصل: قاعدته عريضة، ويضيق لفوق، وقمته مسطح صغير فيه بيت الجدة والجدة والقدر
// الجبل نفسه رسمة (ما يصد)، واللي يصد بس: الحواف المحفورة في وجهه (ledges) والقاعدة
// كل الأرقام بكسل شاشة، مضاعفات 3
//
// الطريق متعرّج (كل حافة عكس اللي تحتها):
//   الحافة ١ (القاعدة، 324): تمشي يمين، فيها فتحة (حفرة لين تحت)
//   الحافة ٢ (246):          تقفز لها من آخر الحافة ١ (يمين)، وتمشي يسار، فيها فتحة
//   الحافة ٣ (168):          تقفز لها من أول الحافة ٢ (يسار)، وتمشي يمين
//   القمة (90):              تقفز لها من آخر الحافة ٣ (يمين)
// كل حافة أعلى بـ 78: البطل (66) + سماكة الحافة (9) يتسع تحت الحافة اللي فوقه،
// والقفزة توصل 138. الفتحات 54 وبس في أماكن ما فوقها حافة (عشان يقدر يقفز)
const TOP_SPACE = 500;      // كم العالم يمتد فوق الشاشة (للجبل)
// على الجبل: مكان رجول البطل على الشاشة (الشاشة 450). الحافة اللي فوقه تطلع عند 172 واللي تحته عند 328،
// وشريط التحكم يبدأ تقريباً عند 398 ومربع الحوار عند 370، فالبطل دايم فوقهم
const HERO_SCREEN_Y = 250;
// نقطة الحفظ: العلم على الحافة ٣ قرب آخرها يمين (بعد القمة، فما فوقه شي يغطي "تم الحفظ")
const CHECKPOINT_X = 3138;
const FLAG_H = 26;   // طول العمود بالبكسل رسم (78) — أطول من البطل (66) عشان القماش يبان فوق راسه
const MOUNTAIN = {
    groundEnd: 2430,        // الأرض العادية تخلص هنا، وتبدأ قاعدة الجبل
    foot: 2385,             // يرجع هنا اللي يطيح (مؤقت لين نقطة الحفظ)
    thick: 9,               // سماكة الحافة
    // القاعدة: صخر صلب من 324 لين تحت، وفيها حفرة (2550-2604)
    base: [[2430, 2550], [2604, 3600]],
    baseY: 324,
    // الحواف: [من x، لين x، رأسها y]
    ledges: [
        [2640, 3165, 246], [3219, 3300, 246],   // الحافة ٢ — الفتحة 3165-3219
        [2760, 3165, 168],                      // الحافة ٣
    ],
    summit: { x0: 2730, x1: 3060, y: 90 },      // القمة
    // الفتحات: [من x، لين x، مستوى الحافة] — اللي يطيح فيها بس ينحسب طاح
    holes: [[2550, 2604, 324], [3165, 3219, 246]],
    // حد الجبل من فوق (يسار ← يمين): نقاط [x, y] والخط بينها مستقيم
    // متعرّج زي جبال فيفا: نتوءات وصخور بارزة، وقمتين صغيرة جنب القمة، والجهتين مو متساوية
    // (اليسار أشد انحدار ونتوءاته أكبر، واليمين أطول وأهدى)
    outline: [
        [2385, 402], [2394, 387], [2403, 390], [2412, 372], [2421, 351], [2430, 324],
        [2442, 315], [2451, 321], [2463, 303], [2475, 306], [2484, 288], [2502, 282],
        [2511, 264], [2523, 270], [2535, 252], [2556, 246], [2565, 228], [2577, 234],
        [2589, 210], [2604, 201], [2616, 207], [2628, 183], [2640, 177], [2649, 156],
        [2661, 162], [2673, 138], [2685, 129], [2694, 105], [2703, 99], [2709, 72],
        [2715, 63], [2721, 69], [2724, 81], [2730, 90],
        [3060, 90], [3066, 81], [3075, 72], [3084, 75], [3093, 87], [3105, 99],
        [3117, 96], [3129, 114], [3144, 120], [3159, 117], [3171, 138], [3186, 150],
        [3201, 147], [3213, 165], [3231, 177], [3246, 174], [3261, 195], [3279, 207],
        [3294, 204], [3312, 225], [3330, 237], [3348, 234], [3366, 255], [3387, 267],
        [3405, 264], [3423, 282], [3444, 291], [3462, 288], [3480, 306], [3501, 315],
        [3519, 312], [3534, 324], [3600, 324],
    ],
    worldW: 3600,
};

// فوق القمة (من اليسار): مكان البطل وقت الطبخ، القدر، الجدة، بيت الجدة
const GRANDMA_X       = 2895;
const GRANDMA_HOUSE_X = 997;   // بوحدة بكسل رسم (2991 شاشة)، عرضه 44

// صحن المحشوش: صحن جص أبيض، وفوقه قطع لحم بني وشحم فاتح
const DISH = {
    rows: [
        '...KKKK...',
        '..KmmmmK..',
        '.KmFmmFmK.',
        'KKKKKKKKKK',
        'KwwwwwwwwK',
        '.KKKKKKKK.',
    ],
    pal: { K: 0x1B1B1B, m: 0x7a3f22, F: 0xe8d2a8, w: 0xF3EEE6 },
};

// القدر: نصه بوحدة بكسل رسم (939 × 3 = 2817 على الشاشة)، وقاعه على سطح القمة
// بين مكان البطل وقت الطبخ (يساره، 2754) والجدة (يمينه، 2895) بمسافة واضحة
const POT_CX = 939;

// يرسم رسمة بكسل في Texture عشان نستخدمها كصورة (Image) — gray: نسخة رمادية
function makePersonTexture(scene, key, rows, pal, gray) {
    const p = {};
    for (const ch in pal) p[ch] = gray ? toGray(pal[ch]) : pal[ch];
    const g = scene.make.graphics({ x: 0, y: 0, add: false });
    drawSprite(g, rows, 0, 0, p);
    g.generateTexture(key, rows[0].length * PX, rows.length * PX);
    g.destroy();
}

// '#2f6fd0' ← 0x2f6fd0 (ألوان المرجع مكتوبة بهالشكل)
function hexInt(hex) {
    return parseInt(hex.slice(1), 16);
}

// يحوّل اللون لرمادي بنفس معادلة convert('L') في المرجع (PIL)
function toGray(c) {
    const r = (c >> 16) & 255, g = (c >> 8) & 255, b = c & 255;
    const L = (r * 19595 + g * 38470 + b * 7471 + 0x8000) >> 16;
    return (L << 16) | (L << 8) | L;
}

// أرقام عشوائية ثابتة (نفس النتيجة كل مرة) — زي random.Random(4) في المرجع
function seededRandom(seed) {
    let a = seed >>> 0;
    return function () {
        a = (a + 0x6D2B79F5) >>> 0;
        let t = a;
        t = Math.imul(t ^ (t >>> 15), t | 1);
        t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
}

// يخلط لونين: t = 0 ← الأول، t = 1 ← الثاني
function mixColor(from, to, t) {
    const a = Phaser.Display.Color.IntegerToColor(from);
    const b = Phaser.Display.Color.IntegerToColor(to);
    const c = Phaser.Display.Color.Interpolate.ColorWithColor(a, b, 100, t * 100);
    return Phaser.Display.Color.GetColor(c.r, c.g, c.b);
}

class GameScene extends Phaser.Scene {
    constructor() {
        super({ key: 'GameScene' });
    }

    preload() {
        this.load.json('dialogues', 'src/dialogues.json');
    }

    create() {
        const W = this.scale.width;
        const H = this.scale.height;

        // شاشة البداية فوق اللعبة. اللعبة تنرسم وراها بس واقفة لين يضغط اللاعب (this.started)
        this.started = false;
        this.scene.launch('StartScene');

        this.dialogues   = this.cache.json.get('dialogues');
        this.dialogueOpen = false;
        this.dialogueLine = 0;
        this.dialogueNpc  = null;

        // العالم أعرض من الشاشة — الكاميرا تمشي مع البطل
        // العالم يمتد فوق الشاشة (TOP_SPACE) عشان الجبل، والكاميرا تطلع مع البطل
        const WORLD_W = MOUNTAIN.worldW;
        this.worldW = WORLD_W;
        this.physics.world.setBounds(0, -TOP_SPACE, WORLD_W, H + TOP_SPACE);
        // ما فيه حد تحت: اللي يطيح بين الصخور ينزل برا الشاشة
        this.physics.world.setBoundsCollision(true, true, true, false);
        this.setupCameras(W, H, WORLD_W);

        // رجوع الألوان بالمجموعات: groupMix[n] من 0 (رمادي) إلى 1 (لونها الكامل)
        // كل شي يتلوّن يتسجل في tintables: { obj, from, to, group }
        this.groupMix  = [0, 0, 0, 0];
        this.tintables = [];

        // الطبيعة بالبكسل: سما، شمس، سحب، جبال فيفا، أرض خضرا، تراب، نخل (مجموعة ٠)
        this.createNature(W, H);

        // اللي يصد البطل (مخفي، للفيزياء بس) — شكله ينرسم في createNature:
        // الأرض العادية لين أول الجبل، وقاعدة الجبل (من 324 لين تحت، وفيها الحفرة)،
        // والحواف المحفورة في وجه الجبل، والقمة. الجبل نفسه رسمة ما تصد
        // passable = حافة ينزل منها البطل بـ ↓ (الحواف والقمة، مو القاعدة ولا الأرض)
        const ground = this.physics.add.staticGroup();
        const solid = (x0, x1, y0, y1, passable = false) => {
            const r = this.add.rectangle((x0 + x1) / 2, (y0 + y1) / 2, x1 - x0, y1 - y0).setVisible(false);
            r.passable = passable;
            ground.add(r);
        };
        solid(0, MOUNTAIN.groundEnd, H - 48, H);
        for (const [x0, x1] of MOUNTAIN.base) solid(x0, x1, MOUNTAIN.baseY, H);
        for (const [x0, x1, y] of MOUNTAIN.ledges) solid(x0, x1, y, y + MOUNTAIN.thick, true);
        const sm = MOUNTAIN.summit;
        solid(sm.x0, sm.x1, sm.y, sm.y + MOUNTAIN.thick, true);

        this.buildVillage(H);

        // القدر: جنب بيت الجدة، مخفي لين ترجع لها بكل المكونات
        this.potGraphics = this.add.graphics().setVisible(false);
        this.drawPot();

        // حالة المهمة
        this.questStarted = false;   // صارت true بعد ما تخلص الجدة كلامها الأول
        this.inventory    = {};      // الأغراض اللي مع البطل: { knife: true, ... }

        // كل شخص: وش يطلب، ووش يعطي
        this.quests = {
            attar:      { item: 'cardamom', ingredient: 'spices',  asked: false, done: false },
            butcher:    { item: 'knife',    ingredient: 'meat',    asked: false, done: false },
            woodcutter: { item: 'rope',     ingredient: 'wood',    asked: false, done: false },
            baker:      { item: 'ember',    ingredient: 'khameer', asked: false, done: false },
        };

        // أماكن القرية: السوق وحطب رجال الحطب ونارهم
        this.buildPlaces(H);

        // أهل القرية — قاع كل شخص يلمس الأرض (H-48)
        this.npcs = [];
        this.addNpc('attar',      460);
        this.addNpc('butcher',    772);
        this.addNpc('baker',      980);
        this.addNpc('woodcutter', 2010);   // رجلين: بين كومة الحطب والنار
        this.addNpc('grandma', GRANDMA_X, false, MOUNTAIN.summit.y);   // فوق قمة الجبل، قدام بيتها
        // مدخل القرية: ٣ أشخاص متجمعين يتكلمون، قريب من مكان بداية البطل
        // الشيخ يطالع يمين، والمرأة والشاب يطالعون يسار (ناحيته)
        this.addNpc('elder', 177);
        this.addNpc('woman', 204, true);
        this.addNpc('youth', 231, true);
        // الثلاثة مجموعة وحدة: تلميح "كلام [E]" واحد فوق المرأة (اللي بالنص)
        this.entrance = this.npcs.filter(n => ENTRANCE_KEYS.includes(n.key));
        const middle  = this.entrance.find(n => n.key === 'woman');
        for (const n of this.entrance) {
            if (n !== middle) { n.tooltip.destroy(); n.tooltip = middle.tooltip; }
        }
        this.introSceneDone = false;   // صارت true بعد مشهد البداية
        this.shareDone      = false;   // صارت true بعد مشهد تعليم الوصفة (share_scene)

        // لوحة اسم فوق كل محل — الاسم من dialogues.json
        for (const key of ['attar', 'butcher', 'baker', 'woodcutter']) {
            const npc = this.npcs.find(n => n.key === key);
            // رجال الحطب: العمود بين كومة الحطب (تخلص 1991) والنار (تبدأ 2044)
            const poleX = key === 'woodcutter' ? 2032 : null;
            this.addShopSign(this.dialogues[key].name, npc.sprite.x, poleX);
        }

        // الأغراض — ما تنشال إلا بعد ما صاحبها يطلبها
        const gy = H - 48;
        this.items = [];
        // y = قاعدة الغرض (المكان اللي قاعد عليه)
        // كل الأرقام مضاعفات 3 عشان البكسل يبقى حاد
        this.addItem('cardamom', 'attar',      1398, gy - 36);  // على طاولة الكشك، جنب الجرار
        this.addItem('knife',    'butcher',    1953, gy - 21);  // فوق كومة الحطب
        this.addItem('rope',     'woodcutter', 1590, gy);       // على الأرض بين البيوت
        this.addItem('ember',    'baker',      2097, gy);       // جنب نار رجال الحطب

        // تلميح "خذ [E]" — واحد مشترك، يطلع فوق الغرض اللي جنبك
        this.pickTooltip = this.makeTooltip(this.dialogues.messages.pickHint);

        // البطل — يبدأ يسار القرية
        // player = مستطيل مخفي للفيزياء بحجم الرسمة (9×22 بكسل رسم)، والرسمة صورة تمشي معه
        const heroRows = PEOPLE.hero.body.length + 1;   // الجسم + سطر الرجول = 22
        const heroCols = PEOPLE.hero.body[0].length;    // 9
        this.player = this.add.rectangle(60, H - 48 - heroRows * PX / 2, heroCols * PX, heroRows * PX)
            .setVisible(false);
        this.physics.add.existing(this.player);
        this.player.body.setCollideWorldBounds(true);

        // رسمات البطل الثلاث: وقوف ومشي ١ ومشي ٢ (ملوّن من البداية — مو من القرية)
        const hero = PEOPLE.hero;
        for (const [frame, feet] of Object.entries(hero.feet)) {
            makePersonTexture(this, 'hero_' + frame, hero.body.concat([feet]), hero.pal, false);
        }
        this.heroImg    = this.add.image(0, 0, 'hero_stand').setOrigin(0.5, 1).setDepth(4);

        // صحن محشوش صغير فوق راس البطل — يطلع بعد الطبخ
        makePersonTexture(this, 'dish', DISH.rows, DISH.pal, false);
        this.dishImg = this.add.image(0, 0, 'dish').setOrigin(0.5, 1).setDepth(5).setVisible(false);
        this.heroFacing = 1;     // 1 = يمين، -1 = يسار
        this.walkTime   = 0;     // يحسب الوقت عشان نبدّل رسمتين المشي

        // بعد ما الفيزياء تحرّك المستطيل، الرسمة تلحقه (postupdate = آخر شي في كل فريم)
        this.events.on('postupdate', () => { this.syncHero(); this.followHeroY(); });
        this.events.on('postupdate', () => this.updateCookSounds());   // صوت التحمير والنار (sound.js)
        // الموسيقى تنخفض وقت الحوار والطبخ كله، وترجع بالتدريج بعدها (sound.js)
        this.events.on('postupdate', () => SFX.musicQuiet(!!(this.dialogueOpen || this.cooking)));
        this.physics.add.collider(this.player, ground, null, this.shouldCollide, this);
        this.followHero();

        // واجهة — setScrollFactor(0) يثبّتها على الشاشة لما الكاميرا تتحرك
        this.add.text(12, 12, 'البطارية ١٪', {
            fontFamily: 'Tajawal',
            fontSize: '18px',
            color: '#1a1a1a',
            rtl: true,
            backgroundColor: 'rgba(255,255,255,0.3)',
            padding: { x: 6, y: 3 },
        }).setOrigin(0, 0).setScrollFactor(0);

        this.titleText = this.add.text(W / 2, 12, 'القرية الرمادية', {
            fontFamily: 'Tajawal',
            fontSize: '22px',
            color: '#1a1a1a',
            rtl: true,
            backgroundColor: 'rgba(243,238,230,0.8)',   // خلفية فاتحة: السما فوق غامقة
            padding: { x: 8, y: 6 },
        }).setOrigin(0.5, 0).setScrollFactor(0);

        // سطر المهمة تحت العنوان: نفس الستايل بس أصغر. يطلع بعد حوار البداية،
        // ويختفي بعد أول كلام مع الجدة (messages.mission)
        this.missionText = this.add.text(W / 2, this.titleText.y + this.titleText.height + 4,
            this.dialogues.messages.mission, {
            fontFamily: 'Tajawal',
            fontSize: '17px',
            color: '#1a1a1a',
            rtl: true,
            backgroundColor: 'rgba(243,238,230,0.8)',
            padding: { x: 8, y: 6 },
        }).setOrigin(0.5, 0).setScrollFactor(0).setVisible(false);

        // تلميح الأزرار — 15px، تحت تحت في أسفل الشاشة (تحت مستوى الأرض)
        // الخلفية مستطيل لحاله أضيق من هامش النص (الهامش 6 إلزامي عشان الحروف ما تنقص)
        const controls = this.add.text(W - 14, H + 3,
            'الأسهم ← → للمشي   مسافة للقفز   ↓ للنزول   E للكلام   M للصوت', {
            fontFamily: 'Tajawal',
            fontSize: '15px',
            color: '#1a1a1a',
            rtl: true,
            padding: { x: 6, y: 6 },
        }).setOrigin(1, 1).setScrollFactor(0).setDepth(1);
        this.add.rectangle(W - 8, H, controls.width, 20, 0xffffff, 0.35)
            .setOrigin(1, 1).setScrollFactor(0).setDepth(0.9);

        this.createIngredientList(W);
        this.createReturnHint(W);
        this.createDialogueBox(W, H);

        this.cursors = this.input.keyboard.createCursorKeys();
        this.eKey    = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.E);
        // M: يكتم ويرجّع كل الأصوات (sound.js)
        this.input.keyboard.on('keydown-M', () => { if (this.started) SFX.toggleMute(); });


        // === أزرار تجربة مؤقتة: ١-٤ تعطيك مكوّن كأنك جبته من صاحبه ===
        // تشتغل حتى قبل الجدة (القائمة تطلع)، وما تشتغل وقت الحوار أو الطبخ
        // ١ لحم وشحم، ٢ بهارات، ٣ حطب، ٤ خمير (نفس ترتيب القائمة)
        // تشتغل بس لو الرابط فيه ?test (مثلاً localhost:3000/?test)، وبدونه ما تسوي شي
        // (أزرار الجرار ١-٥ في الطبخ منفصلة وتشتغل دايم)
        const testMode = new URLSearchParams(window.location.search).has('test');
        const testKeys = testMode ? { ONE: 'butcher', TWO: 'attar', THREE: 'woodcutter', FOUR: 'baker' } : {};
        for (const [code, owner] of Object.entries(testKeys)) {
            this.input.keyboard.on('keydown-' + code, () => {
                if (!this.started || this.dialogueOpen || this.cooking || this.ending) return;
                const q = this.quests[owner];
                if (q.done) return;
                q.asked = true;
                q.done  = true;
                const item = this.items.find(it => it.key === q.item);   // الغرض ينشال من مكانه
                if (item && !item.taken) { item.taken = true; item.gfx.setVisible(false); }
                delete this.inventory[q.item];
                this.showIngredientList();
                this.collectIngredient(q.ingredient);
            });
        }

        this.createCooking(W);
        this.createCheckpoint();
    }

    // ===== نقطة الحفظ =====
    // علم أحمر صغير بالبكسل على الحافة ٣ (قرب آخرها يمين، ما فوقه القمة). لما يلمسه البطل:
    // يرفرف، ويطلع فوقه "تم الحفظ" لثانية، وأي طيحة بعدها ترجعه له مو لأول الجبل
    createCheckpoint() {
        const [, , y] = MOUNTAIN.ledges[2];          // الحافة ٣ (y = 168)
        this.checkpoint = { x: CHECKPOINT_X, y, reached: false };
        this.flagGfx = this.add.graphics({ x: CHECKPOINT_X, y }).setDepth(3);
        this.drawFlag(0);
        this.savedText = this.add.text(CHECKPOINT_X, y - (FLAG_H + 3) * PX, this.dialogues.messages.saved, {
            fontFamily: 'Tajawal',
            fontSize: '18px',
            color: '#ffffff',
            rtl: true,
            backgroundColor: 'rgba(27,27,27,0.75)',
            padding: { x: 6, y: 6 },
        }).setOrigin(0.5, 1).setDepth(15).setVisible(false);
    }

    // يرسم العلم: frame 0 = مفرود، 1 و 2 = يرفرف. أصل الرسمة = تحت العمود (على الحافة)
    drawFlag(frame) {
        const g = this.flagGfx;
        g.clear();
        const K = COLORS.black, R = COLORS.red, P = 0x7a4e2d;
        const T = -FLAG_H;                           // راس العمود
        px(g, K, -1, T, 3, FLAG_H);                  // العمود بخط أسود
        px(g, P,  0, T + 1, 1, FLAG_H - 1);
        // القماش: ٦ عرض × ٤ طول، والرفرفة تحرّك أعمدته فوق وتحت
        const wave = [[0, 0, 0, 0, 0, 0], [0, 0, 1, 1, 0, 0], [0, 1, 1, 0, -1, -1]][frame];
        for (let i = 0; i < 6; i++) {
            px(g, K, 1 + i, T + wave[i], 1, 6);
        }
        px(g, K, 7, T + wave[5], 1, 6);
        for (let i = 0; i < 6; i++) px(g, R, 1 + i, T + 1 + wave[i], 1, 4);
    }

    // كل فريم: لمس العلم أول مرة ← حفظ
    updateCheckpoint(feet) {
        const cp = this.checkpoint;
        if (cp.reached) return;
        if (Math.abs(this.player.x - cp.x) < 6 * PX && Math.abs(feet - cp.y) < 2) {
            cp.reached = true;
            let f = 0;
            this.time.addEvent({ delay: 120, repeat: 7,
                callback: () => this.drawFlag((++f % 2) + 1) });
            this.time.delayedCall(120 * 9, () => this.drawFlag(0));
            this.savedText.setVisible(true);
            this.time.delayedCall(1000, () => this.savedText.setVisible(false));
        }
    }

    // ===== الكاميرات =====
    // تكبير الكاميرا في Phaser يكبّر معه الواجهة الثابتة (scrollFactor 0) ويطلّعها برا الشاشة،
    // فنقسم الرسم على ٣ كاميرات، بالترتيب (اللي بعد ترسم فوق اللي قبل):
    //   bgCam    = السما والشمس والسحب والجبال والتلال والأرض الخضرا البعيدة — ما تتكبّر
    //   worldCam = البيوت والناس والقدر والأرض... — هي اللي تتكبّر وقت الطبخ
    //   uiCam    = الواجهة الثابتة (البطارية، القائمة، مربع الحوار...) — ما تتكبّر
    setupCameras(W, H, worldW) {
        this.bgCam = this.cameras.main;
        this.bgCam.setBounds(0, -TOP_SPACE, worldW, H + TOP_SPACE);
        this.bgCam.setBackgroundColor(COLORS.gray);
        this.worldCam = this.cameras.add(0, 0, W, H).setBounds(0, -TOP_SPACE, worldW, H + TOP_SPACE);
        this.uiCam    = this.cameras.add(0, 0, W, H);

        // كل شي ينضاف للمشهد يتوزع على كاميرته (قبل الرسم في نفس الفريم)
        this.events.on('postupdate', () => this.assignCameras());
    }

    assignCameras() {
        const bgLayers = this.nature
            ? Object.values(this.nature).filter(g => g.scrollFactorX !== 1)
            : [];
        const cams = { bg: this.bgCam, world: this.worldCam, ui: this.uiCam };
        for (const obj of this.children.list) {
            if (obj.camLayer) continue;
            obj.camLayer = bgLayers.includes(obj) ? 'bg'
                         : obj.scrollFactorX === 0 ? 'ui'
                         : 'world';
            for (const name in cams) if (name !== obj.camLayer) cams[name].ignore(obj);
        }
    }

    // كاميرا الخلفية والعالم يلحقون البطل بنفس الطريقة (عشان السحب والجبال تتحرك صح)
    // يمين ويسار: startFollow. فوق وتحت: followHeroY (الـ 0 هنا = startFollow ما يحرّكها لفوق)
    followHero() {
        this.cameraFollowing = true;
        this.bgCam.startFollow(this.player, true, 0.1, 0);
        this.worldCam.startFollow(this.player, true, 0.1, 0);
    }

    // الكاميرا فوق وتحت (على الجبل): رجول البطل على الشاشة عند HERO_SCREEN_Y (نص الشاشة تقريباً)،
    // فتبان حافة فوقه وحافة تحته، ويظل فوق شريط التحكم ومربع الحوار
    //   - يطلع أو يقفز: تلحق آخر مكان وقف عليه (مو كل قفزة)، بهدوء
    //   - ينزل (↓ أو مشى من آخر حافة): تلحق رجوله على طول وبسرعة، عشان يشوف وين بينزل قبل ما يوصل
    // الكاميرا ما تنزل تحت 0 أبداً، فالقرية (وقاعدة الجبل) زي ما هي
    followHeroY() {
        if (!this.cameraFollowing) return;   // وقت الطبخ الكاميرا تتحرك لحالها
        const body = this.player.body;
        const feet = this.player.y + this.player.height / 2;
        // مكان الوقوف يتغيّر بس لما يوقف فعلاً ورجوله على أرض: مو وهو ينزل بـ ↓،
        // ولا لو نصه فوق فتحة (مثلاً رجوله لامسة زاوية الحافة اللي جنب الفتحة)
        if (body.blocked.down && !this.dropping && this.isSupported(feet)) this.standY = feet;
        const stand = this.standY ?? feet;
        const goingDown = feet > stand + 3;
        const ref    = goingDown ? feet : stand;
        const target = Math.min(0, ref - HERO_SCREEN_Y);
        const speed  = goingDown ? 0.3 : 0.1;
        for (const cam of [this.bgCam, this.worldCam]) {
            cam.scrollY += (target - cam.scrollY) * speed;
        }
    }

    // ===== لعبة الطبخ =====
    // ٤ خطوات (CLAUDE.md). الحين مبنية: البداية + الخطوة ١ (ذوّب الشحم) + الخطوة ٢ (قلّب)
    // الكلام كله في dialogues.json ← cooking
    createCooking(W) {
        const c = this.dialogues.cooking;
        this.cooking     = false;   // true = اللاعب عند القدر، والبطل ما يتحرك
        this.cookStep    = 0;       // رقم الخطوة الحالية (١ إلى ٤)
        this.cookPhase   = null;    // 'play' = اللاعب يلعب الخطوة، 'result' = ننتظر
        this.potX        = POT_CX * PX;   // نص القدر (2817)
        this.heroCookX   = 2754;          // مكان البطل وقت الطبخ: يسار القدر فوق القمة، يطالع يمين

        // تلميح "اطبخ [E]" فوق القدر (فوق الغطا لو انحط)
        this.potTooltip = this.makeTooltip(c.potHint)
            .setPosition(this.potX, MOUNTAIN.summit.y - 25 * PX - 6);

        // "الخطوة ١ من ٤" — فوق بالنص، مكان عنوان القرية
        this.stepText = this.add.text(W / 2, 12, '', {
            fontFamily: 'Tajawal',
            fontSize: '22px',
            color: '#1a1a1a',
            rtl: true,
            backgroundColor: 'rgba(243,238,230,0.9)',
            padding: { x: 8, y: 6 },
        }).setOrigin(0.5, 0).setScrollFactor(0).setDepth(15).setVisible(false);

        // شريط الحرارة (الخطوة ١): بالبكسل، ثابت على الشاشة
        this.heatBarW = 80;                                   // عرض الشريط بوحدة بكسل رسم
        const barX = Math.round((W - (this.heatBarW + 2) * PX) / 2);
        this.heatGfx = this.add.graphics({ x: barX, y: 120 })
            .setScrollFactor(0).setDepth(15).setVisible(false);
        this.heatHint = this.add.text(W / 2, 120 + 9 * PX, c.melt.hint, {
            fontFamily: 'Tajawal',
            fontSize: '16px',
            color: '#1b1b1b',
            rtl: true,
            backgroundColor: 'rgba(243,238,230,0.9)',
            padding: { x: 8, y: 6 },
        }).setOrigin(0.5, 0).setScrollFactor(0).setDepth(15).setVisible(false);

        // الخطوة ٢ (التقليب): ١٠ مربعات للتقليبات، وتحتها شريط الوقت — نفس مكان شريط الحرارة
        this.stirGfx = this.add.graphics({ x: barX, y: 120 })
            .setScrollFactor(0).setDepth(15).setVisible(false);
        this.stirHint = this.add.text(W / 2, 120 + 15 * PX, c.stir.hint, {
            fontFamily: 'Tajawal',
            fontSize: '16px',
            color: '#1b1b1b',
            rtl: true,
            backgroundColor: 'rgba(243,238,230,0.9)',
            padding: { x: 8, y: 6 },
        }).setOrigin(0.5, 0).setScrollFactor(0).setDepth(15).setVisible(false);

        this.createSpiceJars(W);

        // الخطوة ٤ (غطّه وخفّف النار): شريط النار — نفس مكان شريط الحرارة
        this.downKey = this.cursors.down;
        this.fireGfx = this.add.graphics({ x: barX, y: 120 })
            .setScrollFactor(0).setDepth(15).setVisible(false);
        this.fireHint = this.add.text(W / 2, 120 + 9 * PX, '', {
            fontFamily: 'Tajawal',
            fontSize: '16px',
            color: '#1b1b1b',
            rtl: true,
            backgroundColor: 'rgba(243,238,230,0.9)',
            padding: { x: 8, y: 6 },
        }).setOrigin(0.5, 0).setScrollFactor(0).setDepth(15).setVisible(false);
    }

    // يخفي أدوات كل الخطوات (الشريط، المربعات، التلميحات)
    hideStepUi() {
        for (const o of [this.heatGfx, this.heatHint, this.stirGfx, this.stirHint,
                         this.fireGfx, this.fireHint]) o.setVisible(false);
        for (const o of this.spiceUi) o.setVisible(false);
    }

    // الخطوة ٣ (البهارات): ٥ جرار بالبكسل، فوق كل جرة رقمها وتحتها اسم البهار
    // الجرة رقم ١ أقصى اليمين (نقرا من اليمين)
    createSpiceJars(W) {
        const c = this.dialogues.cooking;
        this.spiceKeys = ['ONE', 'TWO', 'THREE', 'FOUR', 'FIVE']
            .map(k => this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes[k]));
        this.jarTop = 156;   // رأس الجرار على الشاشة
        this.jarXs  = [0, 1, 2, 3, 4].map(i => W / 2 + (2 - i) * 129);   // نص كل جرة
        this.spiceGfx = this.add.graphics().setScrollFactor(0).setDepth(15);
        const style = (size) => ({
            fontFamily: 'Tajawal',
            fontSize: size,
            color: '#1b1b1b',
            rtl: true,
            backgroundColor: 'rgba(243,238,230,0.9)',
            padding: { x: 6, y: 6 },
        });
        this.jarNums  = this.jarXs.map((x, i) =>
            this.add.text(x, this.jarTop - 6, this.arabicDigits(i + 1), style('18px'))
                .setOrigin(0.5, 1).setScrollFactor(0).setDepth(16));
        this.jarNames = this.jarXs.map(x =>
            this.add.text(x, this.jarTop + 14 * PX + 6, '', style('15px'))
                .setOrigin(0.5, 0).setScrollFactor(0).setDepth(16));
        this.spiceHint = this.add.text(W / 2, this.jarTop + 14 * PX + 44, c.spices.hint, style('16px'))
            .setOrigin(0.5, 0).setScrollFactor(0).setDepth(16);
        this.spiceUi = [this.spiceGfx, ...this.jarNums, ...this.jarNames, this.spiceHint];
        for (const o of this.spiceUi) o.setVisible(false);
    }

    // البطل جنب القدر؟ (القدر طالع، وما نطبخ الحين، وما خلص الطبخ)
    nearPot() {
        return this.returned && !this.cooking && !this.cookingComplete
            && Math.abs(this.player.x - this.potX) < 50
            && Math.abs(this.player.y + this.player.height / 2 - MOUNTAIN.summit.y) < 6   // فوق القمة، مو الحافة اللي تحتها
            && this.player.body.blocked.down;
    }

    // ١٢٣ ← ١٢٣ بالأرقام العربية
    arabicDigits(n) {
        return String(n).replace(/[0-9]/g, d => '٠١٢٣٤٥٦٧٨٩'[d]);
    }

    // البداية: الكاميرا تتكبّر على القدر والجدة، والبطل يوقف
    startCooking() {
        this.cooking = true;
        SFX.fire(true);                        // صوت النار طول الطبخ
        this.potTooltip.setVisible(false);
        for (const npc of this.npcs) npc.tooltip.setVisible(false);
        this.titleText.setVisible(false);
        this.stepText.setVisible(true);

        // البطل يوقف يسار القدر ويطالع يمين، والجدة يمين القدر — القدر كامل بالنص
        this.player.body.reset(this.heroCookX, this.player.y);
        this.heroFacing = 1;

        // الكاميرا على نص المسافة بين البطل (2754) والجدة (2895) = القدر تقريباً
        // y مضبوطة عشان القدر يبان فوق مربع الحوار (66 فوق سطح القمة، زي قبل فوق الأرض)
        const fx = 2826, fy = MOUNTAIN.summit.y - 66, ms = 700;
        this.cameraFollowing = false;
        for (const cam of [this.bgCam, this.worldCam]) {
            cam.stopFollow();
            cam.pan(fx, fy, ms, 'Sine.easeInOut');
        }
        this.worldCam.zoomTo(2, ms, 'Sine.easeInOut');

        this.time.delayedCall(ms, () => this.startStep(1));
    }

    // يغيّر العنوان اللي فوق بالنص. لو طويل يصغّر الخط لين يتسع بين البطارية (يسار)
    // وقائمة المكونات (يمين، تبدأ من x = 582) — العنوان بالنص، فنصه يمين = 582 - 400 - 10
    setTitle(text) {
        const W    = this.scale.width;
        const maxW = 2 * (W - 12 - 2 * 100 - 6 - W / 2 - 10);   // 344
        let size   = 22;
        this.titleText.setFontSize(size).setText(text);
        while (this.titleText.width > maxW && size > 14) {
            size -= 1;
            this.titleText.setFontSize(size);
        }
    }

    // نطلع من الطبخ: الكاميرا ترجع والبطل يتحرك (تنادى في آخر موجة الألوان)
    endCooking() {
        this.cooking   = false;
        this.cookPhase = null;
        SFX.fire(false);
        SFX.sizzle(0);
        this.stepText.setVisible(false);
        this.titleText.setVisible(true);
        this.hideStepUi();
        this.worldCam.zoomTo(1, 700, 'Sine.easeInOut');
        this.followHero();
    }

    // الخطوات بالترتيب — مفتاح كل وحدة في dialogues.json ← cooking
    static COOK_STEPS = ['melt', 'stir', 'spices', 'cover'];

    // يبدأ خطوة: "الخطوة n من ٤" + الجدة تقول الخطوة، وبعدها اللعب
    startStep(n) {
        this.cookStep = n;
        this.hideStepUi();
        this.stepText.setText(
            this.dialogues.cooking.stepLabel.replace('{n}', this.arabicDigits(n)));
        const key = GameScene.COOK_STEPS[n - 1];
        if (n === 3) this.shuffleJars();   // ترتيب الجرار يتلخبط مرة وحدة، والإعادة بنفس الترتيب
        this.openLines(this.dialogues.cooking[key].say, 'grandma', () => this.playStep());
    }

    // نجحت الخطوة: وقفة قصيرة، وبعدها الخطوة اللي بعدها على طول (الكاميرا تظل مكبّرة)
    stepSucceeded() {
        this.cookPhase = 'result';
        SFX.success();
        this.time.delayedCall(800, () => {
            if (this.cookStep < GameScene.COOK_STEPS.length) this.startStep(this.cookStep + 1);
            else this.cookingFinished();
        });
    }

    // خلصت الخطوات الأربع: يختفي كل شي حق الطبخ من فوق، والجدة تتكلم، وبعدها موجة الألوان
    cookingFinished() {
        this.cookingComplete = true;    // القدر ما يقبل طبخ مرة ثانية
        this.cookPhase       = 'done';
        this.hideStepUi();
        this.stepText.setVisible(false);
        this.openLines(this.dialogues.cooking.finish.say, 'grandma', () => this.colorWave());
    }

    // موجة الألوان: دايرة تكبر من القدر لين تغطي القرية كلها، والنقوش تطلع وراها
    // بعدها: العنوان "قرية جازان"، الكاميرا ترجع، البطل يتحرك وفوقه صحن، ومشهد النهاية جاهز
    colorWave() {
        this.worldCam.zoomTo(1, 700, 'Sine.easeInOut');

        const cx = this.potX;
        const cy = MOUNTAIN.summit.y - 15 * PX;          // نص القدر تقريباً (فوق القمة)
        const maxR = 3000;                               // يوصل لأول القرية (x = 0) وزيادة

        // النقوش تطلع بس داخل الدايرة (قناع يكبر مع الموجة)
        const maskShape = this.make.graphics({ add: false });
        this.patternGfx.setMask(maskShape.createGeometryMask());
        this.patternGfx.setVisible(true);

        // الموجة نفسها: حلقة بكسل بألوان النقش، تخف كل ما كبرت
        const ring = this.add.graphics().setDepth(3);

        this.tweens.addCounter({
            from: 0,
            to: 1,
            duration: 3200,
            ease: 'Sine.easeIn',
            onUpdate: (tw) => {
                const t = tw.getValue();
                const r = t * maxR;
                maskShape.clear().fillStyle(0xffffff).fillCircle(cx, cy, r);

                ring.clear().setAlpha(1 - t * 0.7);
                const ru = r / PX;                              // بوحدة بكسل رسم
                const n  = Math.max(16, Math.floor(ru * 0.8));  // كم مربع في الحلقة
                for (let k = 0; k < n; k++) {
                    const a = (k / n) * Math.PI * 2;
                    px(ring, NAQSH[k % 4],
                        Math.round(cx / PX + Math.cos(a) * ru) - 1,
                        Math.round(cy / PX + Math.sin(a) * ru) - 1, 2, 2);
                }
            },
            onComplete: () => {
                ring.destroy();
                this.patternGfx.clearMask(true);   // النقوش كاملة، والقناع ينشال
                maskShape.destroy();
                this.setTitle(this.dialogues.cooking.finish.title);
                // قائمة المكونات وأسماء البهارات (فوق يمين) ما عاد لها داعي
                this.ingredientUi.setVisible(false);
                // سطر المهمة يرجع تحت العنوان بنص التوزيع (العنوان ممكن صغر، فنعيد مكانه)
                this.missionText
                    .setText(this.dialogues.messages.missionShare)
                    .setY(this.titleText.y + this.titleText.height + 4)
                    .setVisible(true);
                // لو طال يصغر خطه، عشان ما يركب على قائمة المكونات (يمين، تبدأ من x = 582)
                const missionMaxW = 2 * (582 - this.scale.width / 2 - 6);   // 352
                for (let size = 17; this.missionText.width > missionMaxW && size > 13; ) {
                    this.missionText.setFontSize(--size);
                }
                this.endCooking();
                this.dishImg.setVisible(true);
                this.finishCooking();              // أهل القرية يتجمعون عند المدخل
            },
        });
    }

    // يبدأ (أو يعيد) اللعب في الخطوة الحالية — الغلط يرجع هنا بس، مو من البداية
    playStep() {
        this.cookPhase = 'play';
        if (this.cookStep === 1) {
            this.heat     = 0;
            this.holding  = false;
            this.eArmed   = false;   // لازم يفك E أول (الضغطة اللي سكّرت الحوار ما تنحسب)
            this.drawHeatBar();
            this.heatGfx.setVisible(true);
            this.heatHint.setVisible(true);
        } else if (this.cookStep === 2) {
            this.stirs     = 0;
            this.lastStir  = null;                     // آخر سهم انضغط: 'L' أو 'R'
            this.stirTime  = GameScene.STIR_TIME;      // الوقت الباقي (ملي ثانية)
            // ننسى أي سهم انضغط وقت الحوار عشان ما ينحسب
            Phaser.Input.Keyboard.JustDown(this.cursors.left);
            Phaser.Input.Keyboard.JustDown(this.cursors.right);
            this.drawStir();
            this.stirGfx.setVisible(true);
            this.stirHint.setVisible(true);
        } else if (this.cookStep === 3) {
            this.spiceNext = 0;                        // كم بهار انحط صح (بترتيب الجدة)
            for (const k of this.spiceKeys) Phaser.Input.Keyboard.JustDown(k);   // ننسى ضغطات وقت الحوار
            this.drawJars();
            for (const o of this.spiceUi) o.setVisible(true);
        } else if (this.cookStep === 4) {
            this.fire     = 1;        // النار كاملة
            this.covered  = false;    // أول شي يغطي بـ E
            this.lowering = false;    // ماسك السهم لتحت؟
            this.eArmed   = false;    // الضغطة اللي سكّرت الحوار ما تنحسب
            this.drawPot(this.fire, false);
            this.drawFireBar();
            this.fireHint.setText(this.dialogues.cooking.cover.hintCover);
            this.fireGfx.setVisible(true);
            this.fireHint.setVisible(true);
        }
    }

    // الخطوة ٤: المنطقة الخضرا = نار صغيرة. تحتها = طفت
    static FIRE_MIN = 0.12;
    static FIRE_MAX = 0.32;

    // ٤. غطّه وخفّف النار: E يغطي، وبعدها السهم لتحت باستمرار ينزّل النار، وتفكه في الأخضر
    updateCover() {
        const c = this.dialogues.cooking.cover;
        if (!this.covered) {
            const e = this.eKey;
            if (!this.eArmed) { if (!e.isDown) this.eArmed = true; return; }
            if (Phaser.Input.Keyboard.JustDown(e)) {
                this.covered = true;
                this.drawPot(this.fire, true);
                this.fireHint.setText(c.hintFire);
                Phaser.Input.Keyboard.JustDown(this.downKey);   // ننسى أي ضغطة قبل
            }
            return;
        }

        if (this.downKey.isDown) {
            this.lowering = true;
            this.fire = Math.max(0, this.fire - 0.35 * this.game.loop.delta / 1000);   // ٣ ثواني تقريباً للآخر
            this.drawPot(this.fire, true);
            this.drawFireBar();
            if (this.fire <= 0) this.failStep(c.out);
        } else if (this.lowering) {
            this.lowering = false;
            if (this.fire < GameScene.FIRE_MIN) this.failStep(c.out);          // صغيرة لدرجة إنها طفت
            else if (this.fire <= GameScene.FIRE_MAX) this.stepSucceeded();   // في الأخضر
            // لسا قوية: ما يصير شي، يكمّل ينزّلها
        }
    }

    // شريط النار: نفس شكل شريط الحرارة، والمنطقة الخضرا قريب من اليسار (نار صغيرة)
    drawFireBar() {
        const g  = this.fireGfx;
        const bw = this.heatBarW;
        g.clear();
        px(g, COLORS.black,   0, 1, bw + 2, 7);
        px(g, COLORS.plaster, 1, 2, bw, 5);
        const z0 = Math.round(GameScene.FIRE_MIN * bw);
        const z1 = Math.round(GameScene.FIRE_MAX * bw);
        px(g, COLORS.green, 1 + z0, 2, z1 - z0, 5);
        const fill = Math.round(this.fire * bw);
        if (fill > 0) px(g, mixColor(COLORS.yellow, COLORS.red, this.fire), 1, 3, fill, 3);
        const mx = Math.min(bw, Math.max(1, fill));
        px(g, COLORS.black, mx, 0, 2, 9);
    }

    // يلخبط الجرار: jarOrder[مكان] = رقم البهار بترتيب الجدة (٠ = فلفل أسود ... ٤ = كركم)
    // لازم يكون مختلف عن ترتيب الجدة
    shuffleJars() {
        const names = this.dialogues.spiceNames;
        let order;
        do {
            order = [0, 1, 2, 3, 4];
            for (let i = order.length - 1; i > 0; i--) {
                const j = Math.floor(Math.random() * (i + 1));
                [order[i], order[j]] = [order[j], order[i]];
            }
        } while (order.every((v, i) => v === i));
        this.jarOrder = order;
        order.forEach((s, pos) => this.jarNames[pos].setText(names[s]));
    }

    // ٣. البهارات: يضغط رقم الجرة اللي فيها البهار الجاي بترتيب الجدة
    updateSpices() {
        for (let pos = 0; pos < 5; pos++) {
            if (!Phaser.Input.Keyboard.JustDown(this.spiceKeys[pos])) continue;
            if (this.jarOrder[pos] === this.spiceNext) {
                this.spiceNext++;
                this.drawJars();
                if (this.spiceNext === 5) this.stepSucceeded();
            } else {
                this.failStep(this.dialogues.cooking.spices.wrong);
            }
            return;   // ضغطة وحدة في الفريم
        }
    }

    // الجرار: فخار بغطا خشب، وفي رقبتها ولوحتها لون البهار
    // الجرة اللي انحطت تنعلّم: إطار أخضر حولها
    drawJars() {
        const g   = this.spiceGfx;
        const pal = {
            K: COLORS.black,
            d: hexInt('#b5653a'),     // فخار (نفس القدر)
            c: hexInt('#7a4e2d'),     // غطا خشب
        };
        // لون كل بهار بترتيب الجدة: فلفل أسود، قرفة، هيل، كمون، كركم
        const spiceColors = [0x3a2a20, 0x8a4a22, 0x7c9a4a, 0xa0784a, COLORS.yellow];
        const rows = [
            '...KKKKKK...',
            '...KccccK...',
            '..KKKKKKKK..',
            '...KssssK...',
            '..KddddddK..',
            '.KddddddddK.',
            'KddKKKKKKddK',
            'KddKssssKddK',
            'KddKssssKddK',
            'KddKKKKKKddK',
            'KddddddddddK',
            '.KddddddddK.',
            '..KddddddK..',
            '...KKKKKK...',
        ];
        g.clear();
        this.jarXs.forEach((x, pos) => {
            const s    = this.jarOrder[pos];
            const done = s < this.spiceNext;      // انحط قبل؟
            const ox   = Math.round(x / PX) - 6;  // بوحدة بكسل رسم
            const oy   = Math.round(this.jarTop / PX);
            if (done) px(g, COLORS.green, ox - 2, oy - 1, 16, 16);   // إطار أخضر
            drawSprite(g, rows, ox, oy, { ...pal, s: spiceColors[s] });
        });
    }

    // غلط: الجدة تقول السبب، وبعدها نعيد نفس الخطوة
    failStep(lines) {
        this.cookPhase = 'result';
        SFX.fail();
        this.noTalkSound = true;   // صوت الحوار ما يطلع هنا، عشان ما يركب على صوت الغلط (openLines)
        this.openLines(lines, 'grandma', () => this.playStep());
    }

    // الخطوة ١: المنطقة الخضرا = الشحم ذاب. قبلها = لسا، وبعدها = احترق
    static HEAT_MIN = 0.6;
    static HEAT_MAX = 0.78;

    // الخطوة ٢: كم تقليبة، وكم وقت (٦ ثواني)
    static STIR_COUNT = 10;
    static STIR_TIME  = 6000;

    // أصوات الطبخ، كل فريم (ما تغيّر شي في اللعب):
    // التحمير وقت لعب الخطوة ١ (يعلى مع الحرارة) والخطوة ٢ (يعلى مع التقليب)، ويسكت وقت الحوار
    // والنار تهدا مع شريط النار في الخطوة ٤
    updateCookSounds() {
        if (!this.cooking) return;
        const playing = this.cookPhase === 'play' && !this.dialogueOpen;
        let sizzle = 0;
        if (playing && this.cookStep === 1) sizzle = 0.3 + 0.7 * this.heat;
        if (playing && this.cookStep === 2) sizzle = 0.4 + 0.06 * this.stirs;
        SFX.sizzle(sizzle);
        SFX.fireSize(this.cookStep === 4 && typeof this.fire === 'number' ? this.fire : 1);
    }

    updateCooking() {
        if (this.cookPhase !== 'play') return;
        if (this.cookStep === 1) this.updateMelt();
        if (this.cookStep === 2) this.updateStir();
        if (this.cookStep === 3) this.updateSpices();
        if (this.cookStep === 4) this.updateCover();
    }

    // ٢. حط اللحم وقلّب: يمين ويسار بالتناوب ١٠ مرات قبل ما يخلص الوقت
    // نفس السهم مرتين ورا بعض ما ينحسب (لازم يتناوب)
    updateStir() {
        const { left, right } = this.cursors;
        let dir = null;
        if (Phaser.Input.Keyboard.JustDown(left))  dir = 'L';
        if (Phaser.Input.Keyboard.JustDown(right)) dir = 'R';
        if (dir && dir !== this.lastStir) {
            this.lastStir = dir;
            this.stirs++;
        }

        this.stirTime -= this.game.loop.delta;
        this.drawStir();

        if (this.stirs >= GameScene.STIR_COUNT) this.stepSucceeded();
        else if (this.stirTime <= 0)             this.failStep(this.dialogues.cooking.stir.stuck);
    }

    // ١٠ مربعات (تتعبّى أصفر مع كل تقليبة)، وتحتها شريط الوقت (ينقص، ويحمرّ آخره)
    drawStir() {
        const g  = this.stirGfx;
        const bw = this.heatBarW;   // نفس عرض شريط الحرارة (80)
        g.clear();
        for (let i = 0; i < GameScene.STIR_COUNT; i++) {
            const x = 2 + i * 8;    // كل مربع 6، وبينهم 2 ← 78 عرض
            px(g, COLORS.black, x, 0, 6, 6);
            px(g, i < this.stirs ? COLORS.yellow : COLORS.plaster, x + 1, 1, 4, 4);
        }
        const left = Math.max(0, this.stirTime / GameScene.STIR_TIME);
        px(g, COLORS.black,   0, 8, bw + 2, 5);
        px(g, COLORS.plaster, 1, 9, bw, 3);
        const fill = Math.round(left * bw);
        if (fill > 0) px(g, mixColor(COLORS.red, COLORS.green, left), 1, 9, fill, 3);
    }

    // ١. ذوّب الشحم: E باستمرار يرفع الحرارة، وتفكه في الأخضر
    updateMelt() {
        const e = this.eKey;
        if (!this.eArmed) {
            if (!e.isDown) this.eArmed = true;
            return;
        }
        const melt = this.dialogues.cooking.melt;
        if (e.isDown) {
            this.holding = true;
            this.heat = Math.min(1, this.heat + 0.4 * this.game.loop.delta / 1000);   // ٢.٥ ثانية للآخر
            this.drawHeatBar();
            if (this.heat >= 1) this.failStep(melt.burnt);
        } else if (this.holding) {
            this.holding = false;
            if (this.heat < GameScene.HEAT_MIN)      this.failStep(melt.tooEarly);
            else if (this.heat > GameScene.HEAT_MAX) this.failStep(melt.burnt);
            else this.stepSucceeded();
        }
    }

    // الشريط: إطار أسود، وجوّاه جص، والمنطقة الخضرا، والحرارة تعبّي من اليسار
    // (أصفر ← أحمر كل ما زادت)، وعلامة سودا عند الحرارة الحالية
    drawHeatBar() {
        const g  = this.heatGfx;
        const bw = this.heatBarW;
        g.clear();
        px(g, COLORS.black,   0, 1, bw + 2, 7);                       // الإطار
        px(g, COLORS.plaster, 1, 2, bw, 5);
        const z0 = Math.round(GameScene.HEAT_MIN * bw);
        const z1 = Math.round(GameScene.HEAT_MAX * bw);
        px(g, COLORS.green, 1 + z0, 2, z1 - z0, 5);                   // المنطقة الخضرا
        const fill = Math.round(this.heat * bw);
        if (fill > 0) {
            px(g, mixColor(COLORS.yellow, COLORS.red, this.heat), 1, 3, fill, 3);   // الحرارة (الصفوف اللي بالنص)
        }
        const mx = Math.min(bw, Math.max(1, fill));
        px(g, COLORS.black, mx, 0, 2, 9);                             // العلامة
    }

    // مشاهد مدخل القرية — كل سطر في intro_scene وshare_scene فيه speaker
    // الثلاثة يُحسبون انكلّموا مع بعض، فالتلميح يختفي عنهم كلهم
    setEntranceTalked(talked) {
        for (const n of this.entrance) n.talked = talked;
        this.entrance[0].tooltip.setVisible(false);
    }

    playIntroScene() {
        this.setEntranceTalked(true);
        this.openLines(this.dialogues.intro_scene, null, () => {
            this.introSceneDone = true;
            // سطر المهمة — بس لو ما كلّم الجدة للحين
            if (!this.questStarted) this.missionText.setVisible(true);
        });
    }

    // مشهد تعليم الوصفة: البطل يعلّم أهل القرية المتجمعين عند المدخل (dialogues.json ← share_scene)
    // بعد آخر جملة: الصحن وسطر المهمة يختفون، وتبدأ النهاية (الطراطيع وشاشة النهاية)
    playShareScene() {
        this.openLines(this.dialogues.share_scene, null, () => {
            this.shareDone = true;
            this.missionText.setVisible(false);
            this.dishImg.setVisible(false);
            this.startEnding();
        });
    }

    // تنادى بعد الطبخ وموجة الألوان (من colorWave): أهل القرية يتجمعون عند المدخل
    finishCooking() {
        this.gatherVillagers();
    }

    // نص تلميح صغير فوق الأشياء (كلام [E] / خذ [E])
    makeTooltip(text) {
        return this.add.text(0, 0, text, {
            fontFamily: 'Tajawal',
            fontSize: '15px',
            color: '#ffffff',
            rtl: true,
            backgroundColor: 'rgba(0,0,0,0.65)',
            padding: { x: 8, y: 6 },
        }).setOrigin(0.5, 1).setDepth(5).setVisible(false);
    }

    // لوحة محل: خشبة على عمود، فوق راس الشخص (فوق مكان تلميح "كلام [E]")
    // poleX (اختياري): مكان العمود بالضبط — اللوحة تنزاح معه
    addShopSign(name, x, poleX) {
        const gy     = this.scale.height - 48;
        const boardY = gy - 112;   // نص اللوحة

        const label = this.add.text(x, boardY, name, {
            fontFamily: 'Tajawal',
            fontSize: '15px',
            color: '#1b1b1b',
            rtl: true,
            padding: { x: 4, y: 6 },
        }).setOrigin(0.5, 0.5).setDepth(2);

        const boardW = label.width + 16;
        const boardH = 28;

        // العمود قريب من طرف اللوحة اليمين — ولو انعطى poleX، اللوحة تنزاح عشانه
        if (poleX != null) {
            x = poleX - boardW / 2 + 6;
            label.setX(x);
        } else {
            poleX = x + boardW / 2 - 6;
        }

        // العمود: من اللوحة للأرض، جنب الشخص ووراه (depth -1 = ورا كل شي)
        this.add.rectangle(poleX, (boardY + gy) / 2, 4, gy - boardY, 0x5a5a5a)
            .setStrokeStyle(1, COLORS.black).setDepth(-1);
        // اللوحة: أبيض الجص بخط أسود ← لون نقش خفيف (مجموعة ٣)
        const board = this.add.rectangle(x, boardY, boardW, boardH, COLORS.plaster)
            .setStrokeStyle(2, COLORS.black).setDepth(1);
        const signIndex = this.tintables.filter(t => t.isSign).length;
        this.tintables.push({ obj: board, from: COLORS.plaster, to: lightNaqsh(signIndex), group: 3, isSign: true });
    }

    // السوق (بسطة العطار) ومكان رجال الحطب
    buildPlaces(H) {
        this.placesGfx = this.add.graphics();
        this.drawPlaces();
    }

    // السوق ونار رجال الحطب وكومة حطبهم — بالبكسل، بدرجة لون مجموعة ٢
    // الكشك والنار منقولة من ref/pixel-jazan-draw.py: نفس الأشكال والألوان
    // المرجع أرضه على 150 وعندنا 134، فكل y من المرجع ينقص 16 (الأحجام 1:1)
    drawPlaces() {
        const g   = this.placesGfx;
        const m   = this.groupMix[2];
        const col = (hex) => mixColor(toGray(hexInt(hex)), hexInt(hex), m);
        const K   = COLORS.black;
        const dy  = -16;                      // تحويل y من المرجع
        g.clear();

        const R    = col('#C0272D');          // أحمر النقش
        const Y    = col('#E3B02A');          // أصفر النقش
        const KH   = col('#C49A62');          // خوص
        const wood = col('#7a4e2d');          // خشب (أعمدة ورجول)

        // مستطيل زي PIL: (x0,y0)-(x1,y1) شامل الطرفين، ومعه خط أسود لو outline
        const rect = (x0, y0, x1, y1, fill, outline) => {
            if (outline) {
                px(g, K, x0, y0 + dy, x1 - x0 + 1, y1 - y0 + 1);
                px(g, fill, x0 + 1, y0 + 1 + dy, x1 - x0 - 1, y1 - y0 - 1);
            } else {
                px(g, fill, x0, y0 + dy, x1 - x0 + 1, y1 - y0 + 1);
            }
        };
        const disc = (x, y, r, c) => {
            for (let ddy = -r; ddy <= r; ddy++) {
                const w = Math.floor(Math.sqrt(r * r - ddy * ddy));
                px(g, c, x - w, y + ddy + dy, w * 2 + 1, 1);
            }
        };

        // ===== الكشك (mx في المرجع = 114، عندنا 441) =====
        const mx = 441;
        // العمودين
        for (const p of [mx, mx + 30]) rect(p, 122, p + 1, 149, wood);
        // المظلة الحمرا بخط أسود
        rect(mx - 2, 116, mx + 33, 122, R, true);
        // الشرشبة: مثلثات صفرا نازلة تحت المظلة، بخط أسود، ورا بعض كل 5
        for (let x = mx - 2; x < mx + 31; x += 5) {
            // صف 123: KYYYYK — صف 124: KYYYYK — صف 125: .KYYK. — صف 126: .KYYK. — صف 127: ..KK..
            px(g, K, x,     123 + dy, 6, 1); px(g, Y, x + 1, 123 + dy, 4, 1);
            px(g, K, x,     124 + dy, 6, 1); px(g, Y, x + 1, 124 + dy, 4, 1);
            px(g, K, x + 1, 125 + dy, 4, 1); px(g, Y, x + 2, 125 + dy, 2, 1);
            px(g, K, x + 1, 126 + dy, 4, 1); px(g, Y, x + 2, 126 + dy, 2, 1);
            px(g, K, x + 2, 127 + dy, 2, 1);
        }
        // الطاولة (خوص بخط أسود) ورجولها
        rect(mx + 2, 138, mx + 29, 142, KH, true);
        rect(mx + 4, 142, mx + 6, 149, wood);
        rect(mx + 25, 142, mx + 27, 149, wood);
        // جرتين فخار على الطاولة: جسم مدوّر ورقبة أغمق
        for (const jx of [mx + 8, mx + 16]) {
            disc(jx, 134, 4, col('#b5653a'));
            rect(jx - 2, 128, jx + 2, 130, col('#8f4a28'));
        }

        // ===== نار رجال الحطب (fx في المرجع = 210، عندنا 684) =====
        const fx = 684;
        // حطب تحت النار
        for (let k = 0; k < 3; k++) rect(fx - 4 + k * 5, 149, fx - 1 + k * 5, 151, col('#6b4226'));
        // المثلث الأصفر بخط أسود: من (fx,150) لـ (fx+4,140) لـ (fx+8,150)
        for (let y = 140; y <= 150; y++) {
            const half = Math.round(4 * (y - 140) / 10);
            const x0 = fx + 4 - half, w = half * 2 + 1;
            px(g, K, x0, y + dy, w, 1);
            if (w > 2 && y < 150) px(g, Y, x0 + 1, y + dy, w - 2, 1);
        }
        // القلب الأحمر: من (fx+2,150) لـ (fx+4,145) لـ (fx+6,150)
        for (let y = 145; y < 150; y++) {
            const half = Math.round(2 * (y - 145) / 5);
            px(g, R, fx + 4 - half, y + dy, half * 2 + 1, 1);
        }

        // ===== كومة حطب رجال الحطب: جذعين تحت وواحد فوقهم =====
        const log = (x, yTop) => {
            px(g, K, x, yTop, 8, 4);
            px(g, col('#8e5e36'), x + 1, yTop + 1, 6, 2);
            px(g, KH, x + 6, yTop + 1, 1, 2);                 // وجه الجذع المقطوع
        };
        const G = (this.scale.height - 48) / PX;              // 134
        // (مزحوحة يسار شوي عشان رجال الحطب الاثنين يتسعون بين الكومة والنار)
        log(645, G - 4);
        log(652, G - 4);
        log(648, G - 7);
    }

    // تنادى مع كل مكون ينجمع: المجموعة الجاية تتلوّن بهدوء خلال ثانية
    raiseColorLevel() {
        const group = Object.keys(this.collected).length - 1;   // ٠..٣
        const anim  = { t: 0 };
        this.tweens.add({
            targets: anim,
            t: 1,
            duration: 1000,
            ease: 'Sine.easeInOut',
            onUpdate: () => {
                this.groupMix[group] = anim.t;
                this.applyColorMix(group);
            },
        });
    }

    // يطبّق درجة المجموعة على أشياءها — يعيد رسم اللي يخصها بس (أخف على الجهاز)
    applyColorMix(group) {
        for (const t of this.tintables) {
            if (t.group === group) t.obj.setFillStyle(mixColor(t.from, t.to, this.groupMix[group]));
        }
        if (group === 0) this.drawNature();
        if (group === 1 || group === 3) this.drawVillage();
        if (group === 1) {
            // أهل القرية: النسخة الملوّنة تبان فوق الرمادية
            for (const img of this.npcColorImages) img.setAlpha(this.groupMix[1]);
        }
        if (group === 2) this.drawPlaces();
    }

    // يضيف غرض في القرية — key: اسمه، owner: الشخص اللي يطلبه
    // الرسمة بكسل من ITEM_SPRITES، تطلع لفوق من (x, y) — y قاعدة الغرض
    // الأغراض رمادية (نفس ألوانها بعد تحويلها لرمادي) لأنها تنشال قبل ما ترجع الألوان كلها
    addItem(key, owner, x, y) {
        const g = this.add.graphics({ x, y }).setDepth(3);
        const { rows, pal } = ITEM_SPRITES[key];
        const grayPal = {};
        for (const ch in pal) grayPal[ch] = toGray(pal[ch]);
        drawSprite(g, rows, -Math.floor(rows[0].length / 2), -rows.length, grayPal);
        const h = rows.length * PX;   // ارتفاع الرسمة — عشان تلميح "خذ [E]" يطلع فوقها
        this.items.push({ key, owner, x, y, h, gfx: g, taken: false });
    }

    // أقرب غرض تقدر تشيله الحين، أو null
    nearestPickableItem() {
        for (const it of this.items) {
            if (it.taken) continue;
            if (!this.quests[it.owner].asked) continue;
            // المسافة لنص الغرض (مو قاعدته)
            const d = Phaser.Math.Distance.Between(this.player.x, this.player.y, it.x, it.y - it.h / 2);
            if (d < 45) return it;
        }
        return null;
    }

    pickUp(item) {
        item.taken = true;
        item.gfx.setVisible(false);
        this.inventory[item.key] = true;
        this.pickTooltip.setVisible(false);
        SFX.pick();
    }

    // ===================== الطبيعة (بكسل) =====================
    // منقولة من ref/pixel-jazan-draw.py: نفس الألوان والمعادلات والأشكال.
    // المرجع 320×180 والأرض عنده على 150. عندنا 267×150 والأرض على 134. فـ:
    //   - الأحجام والعرض 1:1 (بيوتنا أصلاً بحجم بيوت المرجع)
    //   - الارتفاعات فوق الأرض تنضرب في K = 134/150 (ry = تحويل y من المرجع)
    //   - التراب: 30 صف في المرجع ← 16 صف عندنا
    // الرمادي = نفس اللون بعد تحويله لرمادي (زي convert('L') في المرجع)
    //
    // كل طبقة Graphics لحالها. scrollFactor = سرعة الطبقة مع الكاميرا:
    //   0 = ثابتة (السما والشمس والأرض الخضرا)، 0.15 السحب، 0.3 الجبال، 0.6 التلال، 1 = مع العالم
    createNature(W, H) {
        const layer = (depth, sf) => this.add.graphics().setDepth(depth).setScrollFactor(sf);
        this.nature = {
            sky:       layer(-10,  0),
            sun:       layer(-9.5, 0),
            clouds:    layer(-9,   0.15),
            mountains: layer(-8,   0.3),
            hills:     layer(-7,   0.6),
            land:      layer(-6.5, 0),
            palms:     layer(-6,   1),
            ground:    layer(-5,   1),
            rocks:     layer(-5,   1),   // صخور الجبل القصير
        };
        this.drawNature();
    }

    drawNature() {
        const m    = this.groupMix[0];
        const col  = (hex) => mixColor(toGray(hex), hex, m);   // رمادي ← لون المرجع
        const G    = (this.scale.height - 48) / PX;            // سطح الأرض عندنا = 134
        const ROWS = this.scale.height / PX;                   // 150
        const COLS = Math.ceil(this.scale.width / PX);         // 267
        const K    = G / 150;                                  // تحويل الارتفاعات
        const ry   = (y) => Math.round(y * K);
        const n    = this.nature;

        // disc() نفسها اللي في المرجع: صفوف أفقية، العرض int(sqrt(r²-dy²))
        const disc = (g, x, y, r, c) => {
            for (let dy = -r; dy <= r; dy++) {
                const w = Math.floor(Math.sqrt(r * r - dy * dy));
                px(g, c, x - w, y + dy, w * 2 + 1, 1);
            }
        };

        // --- السما: ٦ ألوان، ولما نقرب من اللون الجاي (f > 0.7) بكسلات متداخلة ---
        const SKY = ['#2f6fd0', '#3a80da', '#4b92e3', '#62a6ec', '#7fb9f2', '#a3d0f7'].map(hexInt).map(col);
        const hz  = ry(118);
        const sk  = n.sky;
        sk.clear();
        for (let y = 0; y < hz; y++) {
            const b = y / hz * 6;
            const i = Math.min(5, Math.floor(b));
            const f = b - i;
            px(sk, SKY[i], 0, y, COLS, 1);
            if (f > 0.7 && i < 5) {
                for (let x = y % 2; x < COLS; x += 2) px(sk, SKY[i + 1], x, y, 1, 1);   // (x+y)%2==0
            }
        }

        // --- الشمس: disc(270,26,9) — انقلت لليسار عشان قائمة المكونات ما تغطيها ---
        const su = n.sun;
        su.clear();
        disc(su, 178, ry(26), 9, col(hexInt('#ffe066')));

        // --- السحب: ظل (#d6e9fb) نازل بكسلين، وفوقه أبيض. تتكرر كل 320 عشان تغطي الطبقة ---
        const cl = n.clouds;
        cl.clear();
        const blobs = [[0, 0, 6], [7, 1, 5], [-7, 2, 4], [13, 3, 3], [-12, 3, 3]];
        const shade = col(hexInt('#d6e9fb'));
        const white = col(0xffffff);
        for (const rep of [0, 320]) {
            for (const [cx0, cy0, s] of [[60, 30, 1], [150, 20, 0.8], [215, 44, 0.7]]) {
                const cx = cx0 + rep, cy = ry(cy0);
                for (const [c, off] of [[shade, 2], [white, 0]]) {
                    for (const [dx, dy, r] of blobs) {
                        disc(cl, Math.floor(cx + dx * s), Math.floor(cy + dy * s + off), Math.max(1, Math.floor(r * s)), c);
                    }
                }
            }
        }

        // --- جبال فيفا (بعيدة): yy = 96 + sin(x·.035+1)·10 + sin(x·.011)·8 ---
        const mt = n.mountains;
        mt.clear();
        const mtFill = col(hexInt('#6f9c8e')), mtTop = col(hexInt('#8fb8a9'));
        // العرض يغطي العالم كله مع الجبل القصير: (3924 - 800) × 0.3 + 800 = 1737 ← 600 عمود
        for (let x = 0; x < 600; x++) {
            const yy = ry(Math.floor(96 + Math.sin(x * 0.035 + 1) * 10 + Math.sin(x * 0.011) * 8));
            px(mt, mtFill, x, yy, 1, hz - yy + 1);
            px(mt, mtTop,  x, yy, 1, 1);
        }

        // --- التلال الخضرا (قريبة): yy = 108 + sin(x·.05+.4)·5 + sin(x·.02+2)·4 ---
        const hl = n.hills;
        hl.clear();
        const hlFill = col(hexInt('#3f8a4a')), hlTop = col(hexInt('#5aa35a'));
        const hlBottom = ry(118 + 4);
        // (3924 - 800) × 0.6 + 800 = 2675 ← 900 عمود
        for (let x = 0; x < 900; x++) {
            const yy = ry(Math.floor(108 + Math.sin(x * 0.05 + 0.4) * 5 + Math.sin(x * 0.02 + 2) * 4));
            px(hl, hlFill, x, yy, 1, hlBottom - yy + 1);
            px(hl, hlTop,  x, yy, 1, 1);
        }

        // --- الأرض الخضرا: ٤ شرايط خضرا كل وحدة ٧ صفوف من 118، وبعدها شريط تراب فاتح لين 150 ---
        const ld = n.land;
        ld.clear();
        const landBands = ['#4f9a4c', '#5aa352', '#66ab58', '#73b35e'];
        landBands.forEach((hex, i) => {
            const y1 = ry(118 + i * 7), y2 = ry(125 + i * 7);
            px(ld, col(hexInt(hex)), 0, y1, COLS, y2 - y1);
        });
        // شريط التراب الفاتح نازل لين تحت الشاشة: يبان من بين الصخور لما الكاميرا تطلع
        px(ld, col(hexInt('#d2b07a')), 0, ry(146), COLS, ROWS - ry(146));

        // --- التراب: ٤ شرايط (كل وحدة ٤ صفوف بدل ٨)، وخط أسود فوق، ونقط عشوائية ثابتة ---
        const gr = n.ground;
        gr.clear();
        const worldCols = MOUNTAIN.groundEnd / PX;   // التراب لين أول الجبل بس
        ['#c8a26a', '#b89058', '#a7804a', '#96713f'].forEach((hex, i) => {
            px(gr, col(hexInt(hex)), 0, G + i * 4, worldCols, 4);
        });
        px(gr, col(COLORS.black), 0, G, worldCols, 1);
        // المرجع: 260 نقطة على 320 عمود ← عندنا نفس الكثافة على عرض العالم كله
        const rnd = seededRandom(4);
        const specks = [col(hexInt('#d8b47c')), col(hexInt('#8a6738'))];
        const count = Math.round(260 * worldCols / 320 * (ROWS - G - 1) / 28);
        for (let k = 0; k < count; k++) {
            const x = Math.floor(rnd() * worldCols);
            const y = G + 1 + Math.floor(rnd() * (ROWS - G - 1));
            px(gr, specks[Math.floor(rnd() * 2)], x, y, 1, 1);
        }

        // --- النخل: palm(x, base, h) من المرجع ---
        const pl = n.palms;
        pl.clear();
        const trunkA = col(hexInt('#7a4e2d')), trunkB = col(hexInt('#8e5e36'));
        const frond  = col(COLORS.green),      frondDark = col(hexInt('#155c33'));
        const palm = (x, base, h) => {
            for (let k = 0; k < h; k++) {
                px(pl, Math.floor(k / 3) % 2 ? trunkA : trunkB, x - 1, base - k, 3, 1);
            }
            const top = base - h;
            for (const ang of [-150, -120, -60, -30, -90, -170, -10]) {
                const a = ang * Math.PI / 180;
                for (let t = 0; t < 16; t++) {
                    const xx = Math.trunc(x + Math.cos(a) * t);
                    const yy = Math.trunc(top + Math.sin(a) * t * 0.7 + t * t * 0.03);
                    px(pl, frond,     xx, yy,     1, 1);
                    px(pl, frondDark, xx, yy + 1, 1, 1);
                }
            }
            disc(pl, x, top, 2, frondDark);
        };
        // المرجع فيه نخلتين (42 و36)، عندنا ٦ بين البيوت بالتناوب
        [48, 205, 388, 540, 712, 792].forEach((x, i) => palm(x, G, i % 2 ? 36 : 42));

        // --- الجبل القصير: جبل واحد متصل، يضيق لفوق، وقمته مسطح ---
        // صخر بني ورمادي بطبقات، وشقوق، وشجيرات خضرا، وحده بخط أسود.
        // والحواف المحفورة في وجهه (اللي يمشي عليها البطل) أفتح، وتحتها ظل
        this.drawMountain(n.rocks, col, ROWS);
    }

    // حد الجبل من فوق عند x (بكسل شاشة) — خط مستقيم بين نقاط MOUNTAIN.outline
    mountainTopAt(x) {
        const pts = MOUNTAIN.outline;
        if (x <= pts[0][0]) return pts[0][1];
        for (let i = 1; i < pts.length; i++) {
            const [x1, y1] = pts[i];
            if (x <= x1) {
                const [x0, y0] = pts[i - 1];
                return y0 + (y1 - y0) * (x - x0) / (x1 - x0);
            }
        }
        return pts[pts.length - 1][1];
    }

    drawMountain(g, col, ROWS) {
        g.clear();
        const K      = col(COLORS.black);
        const brown  = col(hexInt('#8a6e52'));
        const brownL = col(hexInt('#a08262'));
        const gray   = col(hexInt('#8e8b85'));
        const grayD  = col(hexInt('#6f6c67'));
        const crack  = col(hexInt('#4e3d2f'));
        const ledgeL = col(hexInt('#c2ab8a'));   // رأس الحافة (فاتح)
        const ledgeM = col(hexInt('#a88f6e'));
        const shadow = col(hexInt('#5e4a38'));
        const pitC   = col(hexInt('#2b2118'));
        const leaf   = col(hexInt('#3f8a4a')), leafD = col(hexInt('#2a6236'));
        const rnd    = seededRandom(11);

        // رأس الجبل لكل عمود (بوحدة بكسل رسم)
        const xa = Math.floor(MOUNTAIN.outline[0][0] / PX);
        const xb = MOUNTAIN.worldW / PX;
        const tops = [];
        for (let x = xa; x < xb; x++) tops.push(Math.round(this.mountainTopAt(x * PX + 1.5) / PX));
        const minTop = Math.min(...tops);

        // الجسم: صف صف. كل صف من أول عمود لآخر عمود الجبل فيه. لونه حسب الطبقة
        const bands = [brown, brown, gray, brownL, gray, grayD];
        for (let y = minTop; y < ROWS; y++) {
            let l = -1, r = -1;
            for (let i = 0; i < tops.length; i++) {
                if (tops[i] <= y) { if (l < 0) l = i; r = i; }
            }
            if (l < 0) continue;
            px(g, bands[Math.floor(y / 4) % bands.length], xa + l, y, r - l + 1, 1);
        }

        // الخط الأسود على حد الجبل: كل عمود من رأسه لين رأس جيرانه (يسد الدرج في المنحدر)
        tops.forEach((t, i) => {
            const nb = Math.max(tops[i - 1] ?? t, tops[i + 1] ?? t);
            px(g, K, xa + i, t, 1, Math.max(1, nb - t + 1));
        });

        // شقوق: خطوط مايلة قصيرة غامقة (أماكن ثابتة)
        for (let k = 0; k < 45; k++) {
            const i = Math.floor(rnd() * tops.length);
            const y = tops[i] + 4 + Math.floor(rnd() * (ROWS - tops[i] - 6));
            const len = 2 + Math.floor(rnd() * 4);
            const dir = rnd() < 0.5 ? -1 : 1;
            for (let s = 0; s < len; s++) px(g, crack, xa + i + s * dir, y + s, 1, 1);
        }

        // الحفرة في القاعدة: غامقة لين تحت، وحوافها بخط أسود
        const b = MOUNTAIN.base;
        for (let k = 0; k + 1 < b.length; k++) {
            const p0 = b[k][1] / PX, p1 = b[k + 1][0] / PX, yb = MOUNTAIN.baseY / PX;
            px(g, K, p0, yb, p1 - p0, ROWS - yb);
            px(g, pitC, p0 + 1, yb + 1, p1 - p0 - 2, ROWS - yb - 1);
        }

        // الحواف المحفورة: خط أسود حواليها، رأس فاتح، وظل تحتها
        const th = MOUNTAIN.thick / PX;   // 3
        const ledge = (x0, x1, y) => {
            const a0 = x0 / PX, a1 = x1 / PX, yu = y / PX;
            px(g, K,      a0 - 1, yu - 1, a1 - a0 + 2, th + 2);
            px(g, ledgeL, a0,     yu,     a1 - a0,     1);
            px(g, ledgeM, a0,     yu + 1, a1 - a0,     th - 1);
            px(g, shadow, a0,     yu + th + 1, a1 - a0, 2);
        };
        for (const [x0, x1] of MOUNTAIN.base) ledge(x0, x1, MOUNTAIN.baseY);
        for (const [x0, x1, y] of MOUNTAIN.ledges) ledge(x0, x1, y);
        const sm = MOUNTAIN.summit;
        ledge(sm.x0, sm.x1, sm.y);

        // شجيرات خضرا صغيرة: على حد الجبل، وعلى وجهه
        const bush = (x, y) => {
            px(g, K,     x - 2, y - 2, 5, 3);
            px(g, K,     x - 3, y - 1, 7, 2);
            px(g, leaf,  x - 1, y - 2, 3, 1);
            px(g, leaf,  x - 2, y - 1, 5, 1);
            px(g, leafD, x - 2, y,     5, 1);
        };
        // ما تنحط فوق القمة (مكان البيت) ولا فوق الحواف
        const onWalk = (xs) => xs >= sm.x0 - 6 && xs <= sm.x1 + 6;
        for (let k = 0; k < 14; k++) {
            const i = 4 + Math.floor(rnd() * (tops.length - 8));
            if (onWalk((xa + i) * PX)) continue;
            bush(xa + i, tops[i]);
        }
        // على الوجه: بعيد عن الحواف (عشان ما تغطي مكان المشي)
        const ledgeYs = [MOUNTAIN.baseY, ...MOUNTAIN.ledges.map(l => l[2]), sm.y].map(y => y / PX);
        for (let k = 0; k < 10; k++) {
            const i = Math.floor(rnd() * tops.length);
            const y = tops[i] + 8 + Math.floor(rnd() * (ROWS - tops[i] - 12));
            if (ledgeYs.some(ly => y > ly - 4 && y < ly + 8)) continue;
            bush(xa + i, y);
        }
    }

    // ===================== البيوت (بكسل) =====================
    // كل الأرقام هنا بوحدة "بكسل رسم" (PX = 3 بكسل شاشة)
    // قاع البيوت = سطح الأرض = 402 بكسل شاشة = 134 بكسل رسم
    buildVillage(H) {
        // [مركز x, العرض, الارتفاع] بوحدة بكسل رسم — آخر بيت (يمين) بيت الجدة
        this.houses = [
            [27,  30, 44],
            [73,  34, 54],
            [130, 28, 46],
            [182, 32, 40],
            [227, 26, 50],
            [293, 36, 46],
            [357, 30, 56],
            [420, 34, 44],
            [496, 40, 50],   // مزحوح شوي يمين عشان الكشك يتسع بينه وبين اللي قبله
            [563, 30, 46],
            [633, 34, 54],
            // بيت الجدة: فوق قمة الجبل (القاع = سطح القمة)
            [GRANDMA_HOUSE_X, 44, 50, MOUNTAIN.summit.y / PX],
        ];
        this.villageGfx = this.add.graphics();
        this.patternGfx = this.add.graphics().setVisible(false);   // النقوش: مخفية لين نهاية الطبخ
        this.drawVillage();
        this.drawPatterns();
    }

    // يرسم البيوت بدرجة لون المجموعات الحالية (يتعاد رسمه مع رجوع الألوان)
    drawVillage() {
        const g   = this.villageGfx;
        const ground = (this.scale.height - 48) / PX;   // 134
        const m1  = this.groupMix[1];                // الأبواب والشبابيك
        const m3  = this.groupMix[3];                // حواف البيوت (الشرفات)
        const doorColors = [COLORS.blue, COLORS.red, COLORS.green, COLORS.blue];
        g.clear();

        this.houses.forEach(([cx, w, h, base], i) => {
            const y0  = base ?? ground;               // قاع البيت (بيت الجدة فوق الجبل)
            const x0  = cx - w / 2;
            const top = y0 - h;
            const roof = mixColor(COLORS.plaster, lightNaqsh(i + 1), m3);

            // الجدار: جص أبيض بخط أسود
            px(g, COLORS.black,   x0 - 1, top - 1, w + 2, h + 1);
            px(g, COLORS.plaster, x0,     top,     w,     h);

            // حافة السطح
            px(g, COLORS.black, x0 - 3, top - 4, w + 6, 4);
            px(g, roof,         x0 - 2, top - 3, w + 4, 2);

            // الشرفات: مربعات صغيرة فوق الحافة
            for (let sx = x0 - 2; sx + 4 <= x0 + w + 2; sx += 5) {
                px(g, COLORS.black, sx,     top - 7, 4, 4);
                px(g, roof,         sx + 1, top - 6, 2, 2);
            }

            // خط أسود تحت مكان النقوش
            px(g, COLORS.black, x0, top + 7, w, 1);

            // الشبابيك (خوص): اثنين لو البيت عريض، واحد لو ضيق
            const winY = top + 12;
            const winXs = w >= 30 ? [x0 + 4, x0 + w - 11] : [cx - 3.5];
            for (const wx of winXs) {
                const x = Math.round(wx);
                px(g, COLORS.black, x,     winY,     7, 6);
                px(g, mixColor(0x8a8a8a, COLORS.palm, m1), x + 1, winY + 1, 5, 4);
                px(g, COLORS.black, x + 1, winY + 3, 5, 1);   // الخشبة اللي بالنص
            }

            // الباب: إطار (رمادي ← أصفر) ثم الباب نفسه بدفتين
            const dx = Math.round(cx);
            px(g, COLORS.black, dx - 7, y0 - 18, 14, 18);
            px(g, mixColor(0x7a7a7a, COLORS.yellow, m1), dx - 6, y0 - 17, 12, 17);
            px(g, COLORS.black, dx - 5, y0 - 16, 10, 16);
            px(g, mixColor(0x5a5a5a, doorColors[i % 4], m1), dx - 4, y0 - 15, 8, 15);
            px(g, COLORS.black, dx,     y0 - 15, 1, 15);   // الفاصل بين الدفتين
        });
    }

    // النقوش: مثلثات ملونة فوق الخط الأسود، ومعيّنات جنب الباب
    // تنرسم مرة وحدة ملونة، وتنخفى/تنظهر كلها مع بعض
    drawPatterns() {
        const g  = this.patternGfx;
        const ground = (this.scale.height - 48) / PX;
        g.clear();
        let c = 0;   // عدّاد الألوان عشان تتناوب

        this.houses.forEach(([cx, w, h, base]) => {
            const y0  = base ?? ground;
            const x0  = cx - w / 2;
            const top = y0 - h;

            // صف مثلثات ورا بعض على طول الشريط، قاعدتها على الخط الأسود (top + 7)
            // كل مثلث: عرض 7 وارتفاع 4، بخط أسود. المسافة 6 = تتشارك الزوايا بدون فراغ
            c = 0;   // كل بيت يبدأ بالأحمر: أحمر، أزرق، أصفر، أخضر
            const n  = Math.floor((w - 3) / 6);
            const sx = x0 + Math.floor((w - (6 * n + 1)) / 2);
            for (let k = 0; k < n; k++) {
                pixelTriangle(g, sx + k * 6, top + 6, NAQSH[c++ % 4]);
            }

            // معيّنات ◆: اثنين يمين الباب واثنين يساره (لو فيه مكان)
            const dx = Math.round(cx);
            for (const ex of [dx - 18, dx - 11, dx + 11, dx + 18]) {
                if (ex - 3 < x0 + 1 || ex + 3 > x0 + w - 2) continue;   // لا يطلع برا الجدار
                pixelDiamond(g, ex, y0 - 10, NAQSH[c++ % 4]);
            }
        });
    }

    createDialogueBox(W, H) {
        // صندوق واطي تحت مستوى الأرض (أعلاه تحت رجول الشخصيات 402)، عشان يبانون كاملين وهم يتكلمون
        // اسم المتكلم يمين، والنص جنبه على نفس السطر (ينكسر لسطرين لو طال)، و"E للمتابعة" تحت يسار
        const boxTop = H - 47;     // 403
        const boxH   = 46;
        this.dlgMidY = boxTop + boxH / 2;   // 426 — نص الصندوق
        this.dlgNameX = W - 30;

        this.dlgBg = this.add.rectangle(
            W / 2, boxTop + boxH / 2, W - 36, boxH, 0x1a1a1a
        ).setAlpha(1).setStrokeStyle(1, 0x555555).setDepth(20).setScrollFactor(0).setVisible(false);

        this.dlgName = this.add.text(this.dlgNameX, this.dlgMidY, '', {
            fontFamily: 'Tajawal',
            fontSize: '14px',
            color: '#c8a96e',
            rtl: true,
            padding: { x: 4, y: 6 },
        }).setOrigin(1, 0.5).setDepth(21).setScrollFactor(0).setVisible(false);

        // مكانه الأفقي وعرض الكسر ينحسبون مع كل سطر (showDialogueLine) حسب طول الاسم
        this.dlgText = this.add.text(0, this.dlgMidY, '', {
            fontFamily: 'Tajawal',
            fontSize: '15px',
            color: '#f0ede8',
            rtl: true,
            lineSpacing: -2,
            padding: { x: 4, y: 6 },
        }).setOrigin(1, 0.5).setDepth(21).setScrollFactor(0).setVisible(false);

        this.dlgHint = this.add.text(26, H - 3, '', {
            fontFamily: 'Tajawal',
            fontSize: '12px',
            color: '#888888',
            rtl: true,
            padding: { x: 4, y: 4 },
        }).setOrigin(0, 1).setDepth(21).setScrollFactor(0).setVisible(false);
    }

    // قائمة المكونات فوق يمين — ٤ خانات (صفين × خانتين)، مخفية لين تخلص الجدة كلامها
    // صفين بدل صف واحد: الخانات تكبر بدون ما توصل لعنوان "القرية الرمادية" في النص
    createIngredientList(W) {
        const names  = this.dialogues.ingredients;
        const order  = ['meat', 'spices', 'wood', 'khameer'];   // يمين←يسار، فوق←تحت
        const slotW  = 100;
        const slotH  = 30;
        const gap    = 6;
        const top    = 10;

        this.collected = {};      // المكونات اللي انجمعت: { meat: true, ... }
        this.slots     = {};
        this.ingredientUi = this.add.container(0, 0).setScrollFactor(0).setDepth(10).setVisible(false);

        order.forEach((key, i) => {
            const col = i % 2;               // ٠ = يمين، ١ = يسار
            const row = Math.floor(i / 2);   // ٠ = فوق، ١ = تحت
            const cx = W - 12 - slotW / 2 - col * (slotW + gap);
            const cy = top + slotH / 2 + row * (slotH + gap);

            const box = this.add.rectangle(cx, cy, slotW, slotH, COLORS.gray)
                .setStrokeStyle(2, COLORS.black);
            // النص مزحوح يمين شوي عشان علامة الصح يسار الخانة
            const label = this.add.text(cx + 8, cy, names[key], {
                fontFamily: 'Tajawal',
                fontSize: '14px',
                color: '#1b1b1b',
                rtl: true,
                padding: { x: 4, y: 6 },
            }).setOrigin(0.5, 0.5);

            // علامة صح مرسومة (مخفية لين ينجمع المكون)
            const check = this.add.graphics();
            check.lineStyle(3, COLORS.black);
            check.beginPath();
            check.moveTo(cx - slotW / 2 + 6,  cy);
            check.lineTo(cx - slotW / 2 + 10, cy + 5);
            check.lineTo(cx - slotW / 2 + 17, cy - 6);
            check.strokePath();
            check.setVisible(false);

            this.ingredientUi.add([box, label, check]);
            this.slots[key] = { box, label, check };
        });

        // أسماء البهارات: سطر تحت القائمة، يطلع مع القائمة من أول ما تطلع
        const bottom = top + 2 * slotH + gap;
        this.spiceNamesText = this.add.text(W - 12, bottom + 6,
            this.dialogues.spiceNames.join('، '), {
            fontFamily: 'Tajawal',
            fontSize: '13px',
            color: '#1b1b1b',
            rtl: true,
            backgroundColor: '#F3EEE6',
            padding: { x: 6, y: 6 },
        }).setOrigin(1, 0);   // يبان ويختفي مع القائمة نفسها (ingredientUi)
        this.ingredientUi.add(this.spiceNamesText);
    }

    showIngredientList() {
        if (this.cookingComplete) return;   // بعد الطبخ القائمة مخفية (حتى لو انضغط زر تجربة)
        this.ingredientUi.setVisible(true);
    }

    // يعلّم خانة المكون — تنادى لما الشخص يعطيك مكونه
    collectIngredient(key) {
        if (this.collected[key]) return;
        this.collected[key] = true;
        SFX.ingredient();
        const slot = this.slots[key];
        slot.box.setFillStyle(COLORS.plaster);
        slot.check.setVisible(true);

        // العالم ياخذ درجة لون أكثر
        this.raiseColorLevel();

        // جمعنا الأربعة؟ ← "ارجع للجدة" + السهم
        if (Object.keys(this.collected).length === 4) {
            this.allCollected = true;
            this.returnMsg.setVisible(true);
            this.grandmaArrow.setVisible(true);
        }
    }

    // رسالة "ارجع للجدة" (ثابتة على الشاشة) + سهم ينط فوق راس الجدة
    createReturnHint(W) {
        this.allCollected = false;
        this.returned     = false;   // صارت true بعد ما ترجع للجدة وتكلمها

        this.returnMsg = this.add.text(W / 2, 52, this.dialogues.messages.backToGrandma, {
            fontFamily: 'Tajawal',
            fontSize: '20px',
            color: '#1b1b1b',
            rtl: true,
            backgroundColor: '#F3EEE6',
            padding: { x: 12, y: 6 },
        }).setOrigin(0.5, 0).setScrollFactor(0).setDepth(10).setVisible(false);

        // السهم: مثلث أسود يأشر لتحت، فوق راس الجدة
        const grandma = this.npcs.find(n => n.key === 'grandma').sprite;
        const tipY    = grandma.y - grandma.height / 2 - 10;   // رأس السهم فوق راسها
        this.grandmaArrow = this.add.triangle(
            grandma.x, tipY - 12,
            0, 0,  24, 0,  12, 20,
            COLORS.black
        ).setStrokeStyle(2, COLORS.plaster).setDepth(6).setVisible(false);

        // ينط فوق وتحت عشان يلفت النظر
        this.tweens.add({
            targets: this.grandmaArrow,
            y: tipY - 24,
            duration: 450,
            yoyo: true,
            repeat: -1,
            ease: 'Sine.easeInOut',
        });
    }

    // يضيف شخص في القرية: رسمة بكسل قاعها على الأرض، بنسختين:
    //   رمادية تحت، وملوّنة فوقها شفافيتها = درجة المجموعة الثانية (تبان شوي شوي)
    // sprite = مستطيل مخفي بنفس حجم الرسمة — مرجع للمسافة ومكان التلميح والسهم
    // faceLeft (اختياري): الشخص يطالع يسار بدل يمين
    // baseY (اختياري): وين يوقف (الجدة فوق قمة الجبل). الافتراضي = أرض القرية
    addNpc(key, x, faceLeft = false, baseY = this.scale.height - 48) {
        const groundTop = baseY;
        const { rows, pal } = PEOPLE[key];
        const w = rows[0].length * PX, h = rows.length * PX;
        makePersonTexture(this, 'npc_' + key + '_gray',  rows, pal, true);
        makePersonTexture(this, 'npc_' + key + '_color', rows, pal, false);

        const left = Math.round((x - w / 2) / PX) * PX;   // على شبكة البكسل
        const grayImg = this.add.image(left, groundTop, 'npc_' + key + '_gray')
            .setOrigin(0, 1).setDepth(1).setFlipX(faceLeft);
        const colorImg = this.add.image(left, groundTop, 'npc_' + key + '_color')
            .setOrigin(0, 1).setDepth(1).setFlipX(faceLeft).setAlpha(this.groupMix[1]);
        this.npcColorImages = this.npcColorImages || [];
        this.npcColorImages.push(colorImg);

        const sprite = this.add.rectangle(left + w / 2, groundTop - h / 2, w, h).setVisible(false);
        // كل شخص له تلميح "كلام [E]" خاص فيه، فوق راسه، يختفي بعد أول كلام معه هو
        const tooltip = this.makeTooltip('كلام  [E]')
            .setPosition(left + w / 2, groundTop - h - 6);
        // images: الرسمتين (رمادي وملوّن) — نحتاجها عشان ننقل الشخص للمدخل بعد الطبخ (gatherVillagers)
        this.npcs.push({ key, sprite, tooltip, talked: false, images: [grayImg, colorImg] });
    }

    // أقرب شخص للبطل في مدى الكلام، أو null
    // لازم البطل واقف (مو بالهوا) ورجوله على نفس مستوى رجول الشخص (نفس الحافة أو الأرض)
    nearestNpc() {
        if (!this.player.body.blocked.down) return null;
        const feet = this.player.y + this.player.height / 2;
        let best = null;
        let bestDist = 70;
        for (const npc of this.npcs) {
            const npcFeet = npc.sprite.y + npc.sprite.height / 2;
            if (Math.abs(feet - npcFeet) > 4) continue;
            const d = Math.abs(this.player.x - npc.sprite.x);
            if (d < bestDist) { best = npc; bestDist = d; }
        }
        return best;
    }

    // عنده كلام الحين؟
    //   الثلاثة عند المدخل قبل الطبخ: بس قبل مشهد البداية
    //   بعد الطبخ: أهل القرية المتجمعين (GATHER_KEYS) لين يخلص share_scene. الجدة دايم (afterCooking)
    hasTalk(npc) {
        if (this.cookingComplete) return GATHER_KEYS.includes(npc.key) ? !this.shareDone : true;
        if (!ENTRANCE_KEYS.includes(npc.key)) return true;
        return !this.introSceneDone;
    }

    // ===== النهاية (قرار ٥ ديسمبر، تعدّلت: التجمّع صار بعد الطبخ على طول) =====
    // بعد share_scene: طراطيع ٥ ثواني تقريباً ← أسود، وشاشة النهاية (dialogues.json ← ending) ← E يعيد اللعبة
    // ← صفحة الوصفة (showRecipePage)
    // this.ending: 'fireworks' ← 'recipe' ← 'recipeDone' ← 'endFade' ← 'end'. وقتها البطل ما يتحرك (update)
    startEnding() {
        if (this.ending) return;
        const W = this.scale.width, H = this.scale.height;
        for (const npc of this.npcs) npc.tooltip.setVisible(false);
        this.potTooltip.setVisible(false);
        this.pickTooltip.setVisible(false);

        // مستطيل أسود فوق كل شي (ثابت على الشاشة، فينرسم بـ uiCam). شفاف لين شاشة النهاية
        this.blackout = this.add.rectangle(0, 0, W, H, 0x000000)
            .setOrigin(0, 0).setScrollFactor(0).setDepth(100).setAlpha(0);
        this.startFireworks();
    }

    // أول ما يخلص الطبخ (والبطل فوق الجبل): أهل القرية ينتقلون لمدخل القرية واقفين صف.
    // فيه فراغ بالنص (x = 400) للبطل. اللي يسار يطالعون يمين واللي يمين يطالعون يسار
    // الجدة تبقى فوق الجبل
    gatherVillagers() {
        const groundY = this.scale.height - 48;
        const midX    = 400;
        const spots = [
            ['elder', 226], ['woman', 268], ['youth', 310], ['attar', 352],
            ['butcher', 448], ['baker', 490], ['woodcutter', 549],
        ];
        for (const [key, x] of spots) {
            const npc  = this.npcs.find(n => n.key === key);
            const w    = npc.sprite.width, h = npc.sprite.height;
            const left = Math.round((x - w / 2) / PX) * PX;   // على شبكة البكسل
            for (const img of npc.images) img.setPosition(left, groundY).setFlipX(x > midX);
            npc.sprite.setPosition(left + w / 2, groundY - h / 2);
            // تلميح "كلام [E]" فوق راسه في مكانه الجديد (الثلاثة يتشاركون تلميح المرأة: ينحط فوقها)
            if (!ENTRANCE_KEYS.includes(key) || key === 'woman') {
                npc.tooltip.setPosition(left + w / 2, groundY - h - 6);
            }
        }
    }

    // الطراطيع: كل وحدة ترتفع من تحت، وتنفجر نقاط بألوان النقش والجص، والنقاط تنزل شوي وتتلاشى
    // كلها مربعات بكسل (PX) في Graphics وحدة تنمسح وتنرسم كل فريم — خفيفة
    startFireworks() {
        this.ending = 'fireworks';
        this.fw = {
            g: this.add.graphics().setDepth(3),
            t: 0,          // كم صار لها (ملي ثانية)
            next: 0,       // متى تطلع اللي بعدها
            rockets: [],
            sparks: [],
        };
    }

    updateFireworks(dt) {
        const fw = this.fw;
        const s  = dt / 1000;
        fw.t += dt;
        const colors = [...NAQSH, COLORS.plaster];
        const rand   = Phaser.Math.Between;

        // تطلع طرطيعة كل ربع ثانية تقريباً لين ٤ ثواني (مع الانفجار الأخير ≈ ٥ ثواني)
        while (fw.t < 4000 && fw.t >= fw.next) {
            fw.rockets.push({
                // على الشاشة وين ما كانت الكاميرا (البطل يوقف وين ما وصل عند أهل القرية)
                x: Math.round(this.worldCam.scrollX / PX) * PX + rand(30, 245) * PX, y: 330,
                vy: -rand(330, 420),
                top: rand(15, 55) * PX,           // وين تنفجر (فوق البيوت)
                color: colors[rand(0, colors.length - 1)],
            });
            fw.next += rand(150, 300);
        }

        for (const r of fw.rockets) {
            r.y += r.vy * s;
            if (r.y <= r.top) {
                r.dead = true;
                SFX.explode();
                const n = rand(18, 26);
                for (let k = 0; k < n; k++) {
                    const a  = (k / n) * Math.PI * 2;
                    const sp = rand(100, 170);
                    const life = rand(800, 1200);
                    fw.sparks.push({
                        x: r.x, y: r.y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp,
                        life, max: life,
                        color: k % 3 === 0 ? COLORS.plaster : r.color,   // لون الطرطيعة ونقاط بيضا
                    });
                }
            }
        }
        fw.rockets = fw.rockets.filter(r => !r.dead);

        for (const p of fw.sparks) {
            p.x += p.vx * s;
            p.y += p.vy * s;
            p.vy += 90 * s;                          // تنزل شوي
            p.vx *= 1 - 1.2 * s;                     // وتبطّي
            p.life -= dt;
        }
        fw.sparks = fw.sparks.filter(p => p.life > 0);

        // الرسم: كل شي على شبكة البكسل، والنقطة ٢×٢ بكسل رسم عشان تبان
        const snap = v => Math.round(v / PX) * PX;
        const D = PX * 2;
        const g = fw.g.clear();
        for (const r of fw.rockets) {
            g.fillStyle(COLORS.yellow, 1).fillRect(snap(r.x), snap(r.y), D, D);
            g.fillStyle(COLORS.yellow, 0.5).fillRect(snap(r.x), snap(r.y) + D, PX, PX * 3);   // ذيل
        }
        for (const p of fw.sparks) {
            // كاملة أول نص عمرها، وبعدين تتلاشى
            g.fillStyle(p.color, Math.min(1, 2 * p.life / p.max)).fillRect(snap(p.x), snap(p.y), D, D);
        }

        if (fw.t >= 4000 && !fw.rockets.length && !fw.sparks.length) this.showRecipePage();
    }

    // ===== صفحة الوصفة (بعد الطراطيع وقبل شاشة النهاية) =====
    // ورقة قديمة بالبكسل فوق خلفية معتمة، والنص (dialogues.json ← recipe_page) ينكتب حرف حرف سطر بعد سطر
    // E وهو ينكتب ما يسوي شي. بعد ما يخلص يطلع "اضغط E للمتابعة"، وE ← شاشة النهاية (showEndScreen)
    // this.ending: 'recipe' (ينكتب) ← 'recipeDone' (خلص)
    showRecipePage() {
        this.ending = 'recipe';
        const W = this.scale.width, H = this.scale.height;
        const rp = this.dialogues.recipe_page;
        const objs = [];

        // الخلفية المعتمة
        objs.push(this.add.rectangle(0, 0, W, H, 0x000000, 0.6).setOrigin(0, 0));

        // الورقة (بوحدة بكسل رسم): x0..x0+w، y0..y0+h
        const x0 = 44, y0 = 4, w = 178, h = 142;
        const paperGfx = this.add.graphics();
        this.drawRecipePaper(paperGfx, x0, y0, w, h);
        objs.push(paperGfx);

        // النصوص: كل وحدة تنحط بمكانها بالنص كامل (عشان نعرف طولها)، وبعدين تنمسح وتنكتب حرف حرف
        const brown = '#4A2E17';
        const style = (size, color, extra = {}) => ({
            fontFamily: 'Tajawal', fontSize: size, color, rtl: true,
            padding: { x: 4, y: 6 }, ...extra,
        });
        const cx     = W / 2;
        const right  = (x0 + w) * PX - 30;          // حافة النص يمين
        const wrapW  = w * PX - 60;
        const body   = (size, color) => style(size, color, { align: 'right', lineSpacing: 4, wordWrap: { width: wrapW } });
        const blocks = [
            // [النص، الستايل، محاذاة (center/right)، المسافة قبله]
            [rp.title,            style('34px', brown, { fontStyle: 'bold' }), 'center', 0],
            [rp.subtitle,         style('17px', '#7A5532'),                   'center', -6],
            [rp.story,            body('17px', brown),                        'right', 16],
            [rp.ingredientsTitle, style('17px', brown, { fontStyle: 'bold' }), 'right', 12],
            [rp.ingredients,      body('17px', brown),                        'right', -4],
            [rp.quote,            body('17px', brown),                        'right', 16],
            [rp.closing,          body('17px', '#7A3A1E'),                    'right', 8],
        ];
        let y = (y0 + 11) * PX;   // تحت زخرفة فوق
        this.recipeLines = [];
        for (const [text, st, align, gap] of blocks) {
            y += gap;
            // العنوان والسطر اللي تحته بالنص (يكبرون من النص للجهتين وهم ينكتبون)
            const t = align === 'center'
                ? this.add.text(cx, y, text, st).setOrigin(0.5, 0)
                : this.add.text(right, y, text, st).setOrigin(1, 0);
            y += t.height - 6;
            this.recipeLines.push({ obj: t, full: text });
            t.setText('');
            objs.push(t);
        }

        // "اضغط E للمتابعة" — تحت، فوق زخرفة تحت. يطلع بعد ما يخلص النص
        this.recipeContinue = this.add.text(cx, (y0 + h - 12) * PX, rp.continue, style('14px', '#8A6A48'))
            .setOrigin(0.5, 1).setVisible(false);
        objs.push(this.recipeContinue);

        // فوق كل شي (فوق الطراطيع والمستطيل الأسود)، ثابتة على الشاشة (uiCam)
        objs.forEach((o, i) => o.setScrollFactor(0).setDepth(102 + (i ? 1 : 0)).setAlpha(0));
        this.recipeObjs = objs;
        this.recipeTyping = { line: 0, chars: 0, wait: 600 };   // يبدأ يكتب بعد ما تبان الورقة
        this.tweens.add({ targets: objs, alpha: 1, duration: 400 });
    }

    // ينكتب حرف حرف: 40 حرف في الثانية تقريباً، ووقفة قصيرة بين كل سطر والثاني
    updateRecipeTyping(dt) {
        const tp = this.recipeTyping;
        tp.wait -= dt;
        while (tp.wait <= 0 && this.ending === 'recipe') {
            const ln = this.recipeLines[tp.line];
            tp.chars++;
            ln.obj.setText(ln.full.slice(0, tp.chars));
            tp.wait += 25;
            if (tp.chars >= ln.full.length) {
                tp.line++;
                tp.chars = 0;
                tp.wait += 250;
                if (tp.line >= this.recipeLines.length) this.finishRecipeTyping();
            }
        }
    }

    // تنادى لما يخلص آخر سطر: النص كله كامل، ويطلع "اضغط E للمتابعة"
    finishRecipeTyping() {
        for (const ln of this.recipeLines) ln.obj.setText(ln.full);
        this.recipeContinue.setVisible(true);
        this.ending = 'recipeDone';
    }

    // E بعد الوصفة: الصفحة تختفي، وشاشة النهاية
    closeRecipePage() {
        this.tweens.add({
            targets: this.recipeObjs, alpha: 0, duration: 400,
            onComplete: () => this.recipeObjs.forEach(o => o.destroy()),
        });
        this.showEndScreen();
    }

    // ورقة قديمة: لون مصفر، حواف متآكلة، ظل خفيف، بقع، وزخرفة نقوش القرية فوق وتحت
    drawRecipePaper(g, x0, y0, w, h) {
        const rnd   = seededRandom(1447);   // ثابت: الحواف نفسها كل مرة
        const paper = 0xEAD9AE, edge = 0xD6BA82, stain = 0xDFC994;

        // الظل
        g.fillStyle(0x000000, 0.35).fillRect((x0 + 2) * PX, (y0 + 2) * PX, w * PX, h * PX);
        // الورقة بدون الحافة الخارجية
        px(g, paper, x0 + 1, y0 + 1, w - 2, h - 2);
        // الحافة الخارجية متآكلة: بعض البكسلات ناقصة، والزوايا مقصوصة
        for (let x = x0 + 2; x < x0 + w - 2; x++) {
            if (rnd() > 0.3) px(g, edge, x, y0, 1, 1);
            if (rnd() > 0.3) px(g, edge, x, y0 + h - 1, 1, 1);
        }
        for (let y = y0 + 2; y < y0 + h - 2; y++) {
            if (rnd() > 0.3) px(g, edge, x0, y, 1, 1);
            if (rnd() > 0.3) px(g, edge, x0 + w - 1, y, 1, 1);
        }
        // حلقة أغمق شوي جوا الحافة (الورق يصفرّ من أطرافه)، ومتقطعة
        for (let x = x0 + 1; x < x0 + w - 1; x++) {
            if (rnd() > 0.45) px(g, edge, x, y0 + 1, 1, 1);
            if (rnd() > 0.45) px(g, edge, x, y0 + h - 2, 1, 1);
        }
        for (let y = y0 + 1; y < y0 + h - 1; y++) {
            if (rnd() > 0.45) px(g, edge, x0 + 1, y, 1, 1);
            if (rnd() > 0.45) px(g, edge, x0 + w - 2, y, 1, 1);
        }
        // (الزوايا مقصوصة: الحافة الخارجية تبدأ بعد الزاوية بـ ٢)
        // بقع خفيفة
        for (let i = 0; i < 14; i++) {
            const sx = x0 + 6 + Math.floor(rnd() * (w - 14));
            const sy = y0 + 14 + Math.floor(rnd() * (h - 28));
            px(g, stain, sx, sy, 1 + Math.floor(rnd() * 3), 1 + Math.floor(rnd() * 2));
        }

        // الزخرفة: صف مثلثات صغير بالنص على خط أسود، ومعيّن على كل جهة (فوق وتحت)
        const n  = 9;
        const sx = x0 + Math.floor((w - (6 * n + 1)) / 2);
        for (const base of [y0 + 7, y0 + h - 4]) {
            px(g, COLORS.black, sx - 2, base, 6 * n + 5, 1);   // الخط الأسود
            for (let k = 0; k < n; k++) pixelTriangle(g, sx + k * 6, base - 1, NAQSH[k % 4]);
            pixelDiamond(g, sx - 7, base - 3, NAQSH[(n + 1) % 4]);
            pixelDiamond(g, sx + 6 * n + 7, base - 3, NAQSH[(n + 2) % 4]);
        }
    }

    // أسود، وبعدها شاشة النهاية بالنص: ٣ سطور + "اضغط E عشان تلعب من جديد"
    showEndScreen() {
        this.ending = 'endFade';
        this.fw.g.destroy();
        const W = this.scale.width, H = this.scale.height;
        const e = this.dialogues.ending;
        const style = (size, color) => ({
            fontFamily: 'Tajawal', fontSize: size, color, rtl: true,
            align: 'center', padding: { x: 4, y: 6 },
        });
        this.tweens.add({
            targets: this.blackout, alpha: 1, duration: 500,
            onComplete: () => {
                const lines = [
                    [e.title,   '44px', '#F3EEE6', H / 2 - 95],
                    [e.line,    '24px', '#F3EEE6', H / 2 - 25],
                    [e.next,    '24px', '#E3B02A', H / 2 + 20],
                    [e.restart, '16px', '#9A9A9A', H / 2 + 95],
                ];
                for (const [text, size, color, y] of lines) {
                    const t = this.add.text(W / 2, y, text, style(size, color))
                        .setOrigin(0.5, 0.5).setScrollFactor(0).setDepth(101).setAlpha(0);
                    this.tweens.add({ targets: t, alpha: 1, duration: 500 });
                }
                SFX.joy();
                this.ending = 'end';
            },
        });
    }

    // وش يقول الشخص الحين — حسب حالة المهمة
    // الكلام يمشي حسب وين وصلت القصة (مو حسب إذا كلمته قبل)
    talkTo(npcKey) {
        // بعد الطبخ: كل واحد له كلام جديد، مهما كانت حالته قبل
        if (this.cookingComplete) {
            if (GATHER_KEYS.includes(npcKey)) {
                // أهل القرية المتجمعين: مشهد تعليم الوصفة مرة وحدة (مشهد البداية ما يطلع أبداً بعد الطبخ)
                if (!this.shareDone) this.playShareScene();
            } else {
                this.openDialogue(npcKey, 'afterCooking');   // الجدة
            }
            return;
        }
        if (npcKey === 'grandma') {
            if (!this.questStarted) {
                this.openDialogue('grandma', 'intro', () => {
                    this.questStarted = true;
                    this.missionText.setVisible(false);   // سطر المهمة يختفي بعد أول كلام مع الجدة
                    this.showIngredientList();
                });
            } else if (this.allCollected) {
                // جبت الأربعة: كلام جديد، وتختفي الرسالة والسهم
                this.openDialogue('grandma', 'return', () => {
                    this.returned = true;
                    this.returnMsg.setVisible(false);
                    this.grandmaArrow.setVisible(false);
                    this.showPot();   // بعدها: "اطبخ [E]" عند القدر
                });
            } else {
                this.openDialogue('grandma', 'waiting');
            }
            return;
        }
        // أهل مدخل القرية قبل الطبخ: مشهد البداية مرة، وبعدها ما فيه كلام
        if (ENTRANCE_KEYS.includes(npcKey)) {
            if (!this.introSceneDone) this.playIntroScene();
            return;
        }
        // باقي الناس: نفس الطريقة للأربعة
        const q = this.quests[npcKey];
        if (!this.questStarted) {
            this.openDialogue(npcKey, 'idle');            // قبل الجدة: تذمر
        } else if (q.done) {
            this.openDialogue(npcKey, 'done');            // خلّصنا معه
        } else if (!q.asked) {
            this.openDialogue(npcKey, 'request', () => {  // يطلب الغرض
                q.asked = true;
            });
        } else if (this.inventory[q.item]) {
            this.openDialogue(npcKey, 'thanks', () => {   // جبت الغرض: يعطيك المكون
                delete this.inventory[q.item];
                q.done = true;
                this.collectIngredient(q.ingredient);
            });
        } else {
            this.openDialogue(npcKey, 'waiting');         // لسا ما جبته
        }
    }

    // npcKey: مين يتكلم (attar, grandma...)
    // stateKey: أي مجموعة كلام (idle, request, waiting, thanks, intro, return)
    // onDone: (اختياري) يشتغل لما ينسكر الحوار
    openDialogue(npcKey, stateKey, onDone) {
        // هذا الشخص انكلّم — تلميحه ما يرجع
        const who = this.npcs.find(n => n.key === npcKey);
        if (who) {
            who.talked = true;
            who.tooltip.setVisible(false);
        }
        this.openLines(this.dialogues[npcKey][stateKey], npcKey, onDone);
    }

    // يفتح مربع الحوار على أي قائمة سطور
    // npcKey: المتكلم الافتراضي للسطور اللي ما فيها speaker (null لو كلها فيها)
    openLines(lines, npcKey, onDone) {
        this.dialogueLines = lines;
        this.dialogueDone  = onDone || null;
        this.dialogueOpen  = true;
        this.dialogueNpc   = npcKey;
        this.dialogueLine  = 0;
        // صوت فتح الحوار — مو بعد غلط الطبخ (failStep)، لأن له صوته
        if (!this.noTalkSound) SFX.talk();
        this.noTalkSound = false;

        this.showDialogueLine();

        this.dlgBg.setVisible(true);
        this.dlgName.setVisible(true);
        this.dlgText.setVisible(true);
        this.dlgHint.setVisible(true);
    }

    // يعرض السطر رقم this.dialogueLine، مع اسم المتكلم فوق المربع.
    // السطر في dialogues.json يكون واحد من شكلين:
    //   "نص"                                  ← يقوله الشخص اللي نكلمه (زي قبل)
    //   { "speaker": "hero", "text": "نص" }   ← يقوله البطل
    //   (speaker يقدر يكون كمان مفتاح أي شخص: "grandma"، "attar"...)
    showDialogueLine() {
        const line    = this.dialogueLines[this.dialogueLine];
        const text    = typeof line === 'string' ? line : line.text;
        const speaker = (typeof line === 'object' && line.speaker) || this.dialogueNpc;
        const isHero  = speaker === 'hero';

        this.dlgName.setText(this.dialogues[speaker].name);
        this.dlgName.setColor(isHero ? '#a9bde8' : '#c8a96e');   // البطل بلون ثاني
        // النص يبدأ يسار الاسم، ويوصل لين قبل "E للمتابعة"
        const textRight = this.dlgNameX - this.dlgName.width - 6;
        this.dlgText.setX(textRight).setWordWrapWidth(textRight - 110).setText(text);

        const isLast = this.dialogueLine === this.dialogueLines.length - 1;
        this.dlgHint.setText(isLast ? 'E للإغلاق' : 'E للمتابعة');
    }

    advanceDialogue() {
        const lines = this.dialogueLines;
        this.dialogueLine++;

        if (this.dialogueLine < lines.length) {
            this.showDialogueLine();
        } else {
            this.dialogueOpen = false;
            this.dialogueNpc  = null;
            this.dlgBg.setVisible(false);
            this.dlgName.setVisible(false);
            this.dlgText.setVisible(false);
            this.dlgHint.setVisible(false);

            const done = this.dialogueDone;
            this.dialogueDone = null;
            if (done) done();
        }
    }

    // القدر بالبكسل: قدر فخار على ٣ حجار وتحته نار. ألوان الفخار والنار من المرجع
    // مكانه: فوق القمة، بين مكان البطل وقت الطبخ (يسار) والجدة (يمين)، بوحدة بكسل رسم
    // fire: حجم النار من 0 (طافية) إلى 1 (كاملة). lid: عليه غطا ولا لا
    drawPot(fire = 1, lid = false) {
        const g   = this.potGraphics;
        const G   = MOUNTAIN.summit.y / PX;          // 30 = سطح القمة
        const cx  = POT_CX;                          // 2817 بكسل شاشة
        const K   = COLORS.black;
        const clay      = hexInt('#b5653a');         // فخار (جرار المرجع)
        const clayDark  = hexInt('#8f4a28');
        const clayLight = hexInt('#cf7f50');
        const log       = hexInt('#6b4226');         // حطب النار (المرجع)
        const stone     = 0x7a7a7a;
        g.clear();

        // الحطب تحت
        for (let k = 0; k < 3; k++) px(g, log, cx - 8 + k * 6, G - 1, 4, 2);

        // النار: مثلث أصفر بخط أسود وقلبه أحمر (زي نار المرجع). يصغر مع fire
        const n = Math.round(6 * fire);              // كم صف (٦ = كاملة، ٠ = طافية)
        for (let r = 0; r < n; r++) {
            const half = Math.max(1, Math.round((n - r) * 1.4));
            const y = G - 2 - r;
            px(g, K, cx - half - 1, y, half * 2 + 3, 1);
            px(g, COLORS.yellow, cx - half, y, half * 2 + 1, 1);
            if (half >= 2) px(g, COLORS.red, cx - half + 2, y, half * 2 - 3, 1);
        }

        // الحجار الثلاث
        for (const sx of [cx - 8, cx, cx + 8]) {
            px(g, K, sx - 2, G - 5, 5, 5);
            px(g, stone, sx - 1, G - 4, 3, 4);
        }

        // جسم القدر: صفوف من تحت لفوق، كل صف نص عرضه (١٠ صفوف = 30 بكسل شاشة)
        const halves = [4, 5, 6, 7, 7, 7, 7, 6, 5, 4];
        const bottom = G - 6;
        px(g, K, cx - 4, bottom + 1, 9, 1);                       // خط القاع
        halves.forEach((h, i) => {
            const y = bottom - i;
            px(g, K,    cx - h - 1, y, h * 2 + 3, 1);              // الخط الأسود
            px(g, clay, cx - h,     y, h * 2 + 1, 1);
        });
        const topY = bottom - halves.length;                       // فوق آخر صف
        // لمعة على يسار الجسم
        px(g, clayLight, cx - 5, bottom - 6, 1, 3);
        // حزام غامق بالنص
        px(g, clayDark, cx - 6, bottom - 4, 13, 1);

        // الرقبة والحافة
        px(g, K,        cx - 5, topY - 2, 11, 3);
        px(g, clayDark, cx - 4, topY - 1, 9, 1);

        // الغطا: قبة خشب فوق الحافة، ومقبض صغير
        if (lid) {
            const wood = hexInt('#7a4e2d');
            px(g, K,    cx - 7, topY - 4, 15, 2);
            px(g, wood, cx - 6, topY - 3, 13, 1);
            px(g, K,    cx - 5, topY - 6, 11, 2);
            px(g, wood, cx - 4, topY - 5, 9, 1);
            px(g, K,    cx - 1, topY - 8, 3, 2);                   // المقبض
        }
    }

    // يطلع القدر (لما ترجع للجدة بكل المكونات)
    showPot() {
        this.potGraphics.setVisible(true);
    }

    // رسمة البطل تلحق مستطيل الفيزياء، وتختار وقوف/مشي، وتلتفت حسب الاتجاه
    syncHero() {
        const body = this.player.body;
        const vx   = body.velocity.x;
        if (vx > 0) this.heroFacing = 1;
        if (vx < 0) this.heroFacing = -1;

        let frame = 'hero_stand';
        if (!body.blocked.down) {
            frame = 'hero_walk1';                                   // في الهوا: رجول مفتوحة
        } else if (vx !== 0) {
            this.walkTime += this.game.loop.delta;
            frame = Math.floor(this.walkTime / 150) % 2 ? 'hero_walk2' : 'hero_walk1';
        } else {
            this.walkTime = 0;
        }

        // صوت خطوة مع كل تبديل بين رسمتين المشي — بس وهو يمشي على الأرض (مو واقف ولا بالهوا)
        if (body.blocked.down && vx !== 0 && frame !== this.heroImg.texture.key) SFX.step();

        this.heroImg
            .setTexture(frame)
            .setFlipX(this.heroFacing < 0)
            .setPosition(this.player.x, this.player.y + this.player.height / 2);

        // الصحن ماسكه بيديه قدامه: على مستوى اليد (صف ١١ من الرسمة)، ناحية الاتجاه اللي يطالعه
        const top = this.player.y - this.player.height / 2;
        this.dishImg
            .setPosition(this.player.x + this.heroFacing * 4 * PX, top + 13 * PX)
            .setFlipX(this.heroFacing < 0);
    }

    // طاح في فتحة؟ (حفرة القاعدة أو فتحة الحافة ٢)
    // تنحسب على وين وصل، مو على كم نزل: بس لو طاح داخل فتحة من الحافة اللي هي فيها
    // (آخر مكان وقف فيه بنفس مستوى الفتحة)، ونصه فوق الفتحة، ونزل تحت مستواها
    // أي نزلة ثانية (↓، أو من آخر حافة، أو قفزة لحافة تحت، أو من فوق ومرّ فوق فتحة) مو طيحة:
    // يوقف وين ما وصل (حافة، القاعدة، أو أرض القرية)
    fellInHole() {
        if (this.player.y > this.scale.height + 100) return true;   // نزل برا الشاشة (ما فيه شي يوقف عليه)
        const bottom = this.player.y + this.player.height / 2;
        const x = this.player.x;
        return MOUNTAIN.holes.some(([x0, x1, y]) =>
            x > x0 + 6 && x < x1 - 6
            && this.standY !== undefined && Math.abs(this.standY - y) < 2
            && bottom > y + 12);
    }

    // البطل واقف فعلاً على أرض؟ يعني نصه مو فوق فتحة بنفس مستوى رجوله
    isSupported(feet) {
        const x = this.player.x;
        return !MOUNTAIN.holes.some(([x0, x1, y]) => Math.abs(feet - y) < 2 && x > x0 && x < x1);
    }

    // واقف على حافة ينزل منها بـ ↓؟ (الحواف والقمة، مو القاعدة ولا أرض القرية)
    onPassableLedge(bottom) {
        const x = this.player.x;
        const ledges = [...MOUNTAIN.ledges,
            [MOUNTAIN.summit.x0, MOUNTAIN.summit.x1, MOUNTAIN.summit.y]];
        return ledges.some(([x0, x1, y]) => Math.abs(bottom - y) < 2 && x > x0 - 14 && x < x1 + 14);
    }

    // الحافة اللي ينزل منها البطل ما تصده لين يعدّيها
    shouldCollide(player, obj) {
        return !(this.dropping && obj.passable && Math.abs(obj.body.top - this.dropFromY) < 2);
    }

    update(time, delta) {
        const body = this.player.body;
        const { left, right, space } = this.cursors;

        // قبل ما تبدأ اللعبة (شاشة البداية فوقها): البطل واقف، وكل ضغطة تنقرا وتنرمى،
        // فالضغطة اللي تبدأ فيها اللعبة ما تنحسب داخلها
        if (!this.started) {
            body.setVelocityX(0);
            for (const k of [this.eKey, space, this.cursors.down, ...this.spiceKeys]) {
                Phaser.Input.Keyboard.JustDown(k);
            }
            return;
        }

        // النهاية: البطل واقف، والطراطيع تشتغل. في شاشة النهاية E يعيد اللعبة من البداية
        // (نعيد تحميل الصفحة: أضمن من إعادة المشهد، كل شي يرجع زي أول مرة)
        if (this.ending) {
            body.setVelocityX(0);
            if (this.ending === 'fireworks') this.updateFireworks(delta);
            // نقرا E كل فريم، عشان ضغطة قبل صفحة الوصفة أو شاشة النهاية ما تنحسب بعدين
            const ePressed = Phaser.Input.Keyboard.JustDown(this.eKey);
            // E وهو ينكتب ما يسوي شي: الصفحة لازم تنكتب كاملة. والضغطة تنقرا وتنرمى هنا،
            // فما تنحفظ وتقفل الصفحة أول ما تخلص الكتابة
            if (this.ending === 'recipe') {
                this.updateRecipeTyping(delta);
            } else if (this.ending === 'recipeDone' && ePressed) {
                this.closeRecipePage();                     // ← شاشة النهاية
            }
            if (this.ending === 'end' && ePressed) window.location.reload();
            return;
        }

        // وقت الحوار: البطل واقف، ولا يقفز ولا ينزل. تلميحات الكلام مخفية
        if (this.dialogueOpen) {
            body.setVelocityX(0);
            for (const npc of this.npcs) npc.tooltip.setVisible(false);
            // نستهلك ضغطات المسافة و↓ وقت الحوار، عشان ما يقفز (أو ينزل) أول ما يتسكّر
            Phaser.Input.Keyboard.JustDown(space);
            Phaser.Input.Keyboard.JustDown(this.cursors.down);
            if (Phaser.Input.Keyboard.JustDown(this.eKey)) {
                this.advanceDialogue();
            }
            return;
        }

        // الطيحة (مؤقت لين تنبني نقطة الحفظ): بس لو طاح في فتحة ← يرجع لأول الجبل
        // النزول المقصود (↓، أو المشي من آخر حافة) ما ينحسب طيحة
        // يرجع لنقطة الحفظ لو لمسها، ولا لأول الجبل
        if (this.fellInHole()) {
            const cp = this.checkpoint;
            const [rx, ry] = cp.reached ? [cp.x, cp.y] : [MOUNTAIN.foot, this.scale.height - 48];
            body.reset(rx, ry - this.player.height / 2);
            this.standY   = ry;
            this.dropping = false;
        }

        // النزول المقصود: خلص لما يعدّي الحافة اللي نزل منها
        const bottom = this.player.y + this.player.height / 2;
        if (this.dropping && bottom > this.dropFromY + MOUNTAIN.thick + 3) this.dropping = false;

        this.updateCheckpoint(bottom);

        // وقت الطبخ: البطل واقف، والأزرار للطبخ بس
        if (this.cooking) {
            body.setVelocityX(0);
            this.updateCooking();
            return;
        }

        if (left.isDown)       { body.setVelocityX(-200); }
        else if (right.isDown) { body.setVelocityX(200);  }
        else                   { body.setVelocityX(0);    }

        if (Phaser.Input.Keyboard.JustDown(space) && body.blocked.down) {
            body.setVelocityY(-440);
        }

        // ↓ على حافة (مو القاعدة ولا أرض القرية): ينزل للي تحتها
        if (Phaser.Input.Keyboard.JustDown(this.cursors.down) && body.blocked.down
            && this.onPassableLedge(bottom)) {
            this.dropping  = true;
            this.dropFromY = bottom;
        }

        const near = this.nearestNpc();
        const item = this.nearestPickableItem();

        // "كلام [E]" فوق أي شخص قريب عنده كلام، كل مرة (يختفي لما يبعد أو وقت الحوار)
        // (نخفي الكل أول، لأن الثلاثة اللي عند المدخل يتشاركون تلميح واحد)
        // "اطبخ [E]" فوق القدر — له الأولوية على كلام الجدة اللي جنبه
        const pot = !item && this.nearPot();
        this.potTooltip.setVisible(pot);

        for (const npc of this.npcs) npc.tooltip.setVisible(false);
        if (near && this.hasTalk(near) && !item && !pot) near.tooltip.setVisible(true);

        // "خذ [E]" فوق الغرض لو صاحبه طلبه
        if (item) {
            this.pickTooltip.setPosition(item.x, item.y - item.h - 6).setVisible(true);
        } else {
            this.pickTooltip.setVisible(false);
        }

        // E: الغرض أول (لو فيه)، بعدين الكلام
        if (Phaser.Input.Keyboard.JustDown(this.eKey)) {
            if (item)      this.pickUp(item);
            else if (pot)  this.startCooking();
            else if (near) this.talkTo(near.key);
        }
    }
}

const config = {
    type: Phaser.AUTO,
    parent: 'game-container',
    // اللعبة تكبر وتصغر مع النافذة: Phaser يكبّر الشاشة كلها (16:9) لين تملأ النافذة بدون قص، ويحطها بالنص
    // داخل اللعبة الحجم باقي 800×450، فكل الأرقام في الكود ما تتغيّر
    // البكسل يبقى حاد بالـ CSS (image-rendering: pixelated في index.html) — مو pixelArt (CLAUDE.md)
    scale: {
        mode: Phaser.Scale.FIT,
        autoCenter: Phaser.Scale.CENTER_BOTH,
        width: 800,
        height: 450,
        // ما تكبر أكثر من ضعفين: على الشاشات الكبيرة كل بكسل ٢×٢ بالضبط والنص واضح
        // (تحت هالحجم تصغر عادي مع النافذة)
        max: { width: 1600, height: 900 },
    },
    roundPixels: true,   // الكاميرا ما توقف بين بكسلين — البكسل يبقى حاد
    physics: {
        default: 'arcade',
        arcade: { gravity: { y: 700 }, debug: false },
    },
    scene: [GameScene],   // + StartScene (تنضاف في startGame، لأنها معرّفة تحت)
};

// ===== شاشة البداية (قرار ٥ ديسمبر) =====
// البوستر (img/poster.jpg) بالنص بارتفاع الشاشة كامل، والجوانب غامقة، وتحت سطر يومض.
// أي زر أو نقرة: الصوت يشتغل (sound.js يسمع نفس الضغطة)، والكانفس ياخذ الـ focus،
// والشاشة تتلاشى، وبعدها GameScene تبدأ (started). الضغطة نفسها ما تنحسب داخل اللعبة.
// لو البوستر ما تحمّل: اسم اللعبة بخط كبير بداله
class StartScene extends Phaser.Scene {
    constructor() {
        super({ key: 'StartScene' });
    }

    preload() {
        this.posterFailed = false;
        this.load.on('loaderror', () => { this.posterFailed = true; });
        this.load.image('poster', 'img/poster.jpg');
    }

    create() {
        const W = this.scale.width, H = this.scale.height;
        const objs = [];

        // خلفية غامقة (كحلي غامق قريب من ليل السما)
        objs.push(this.add.rectangle(0, 0, W, H, 0x14182B).setOrigin(0, 0));

        if (!this.posterFailed && this.textures.exists('poster')) {
            const src = this.textures.get('poster').getSourceImage();
            const h = H, w = Math.round(src.width * H / src.height);   // ارتفاع الشاشة كامل
            objs.push(this.add.image(W / 2, H / 2, 'poster').setDisplaySize(w, h));
        } else {
            objs.push(this.add.text(W / 2, H / 2 - 30, 'سارق التراث', {
                fontFamily: 'Tajawal', fontSize: '64px', color: '#F3EEE6',
                rtl: true, padding: { x: 8, y: 12 },
            }).setOrigin(0.5));
        }

        // السطر اللي يومض تحت، فوق البوستر
        const hint = this.add.text(W / 2, H - 22, 'اضغط أي زر أو انقر للبدء', {
            fontFamily: 'Tajawal', fontSize: '18px', color: '#F3EEE6', rtl: true,
            backgroundColor: 'rgba(27,27,27,0.8)', padding: { x: 12, y: 6 },
        }).setOrigin(0.5, 1);
        objs.push(hint);
        this.tweens.add({ targets: hint, alpha: 0.25, duration: 600, yoyo: true, repeat: -1 });

        const begin = () => {
            if (this.begun) return;
            this.begun = true;
            // الكانفس ياخذ الـ focus عشان الأزرار توصل للعبة (Safari على ماك)
            const canvas = this.game.canvas;
            canvas.setAttribute('tabindex', '0');
            canvas.focus();
            window.focus();
            this.tweens.killTweensOf(hint);
            this.tweens.add({
                targets: objs, alpha: 0, duration: 500,
                onComplete: () => {
                    this.scene.get('GameScene').started = true;
                    this.scene.stop();
                },
            });
        };
        this.input.keyboard.once('keydown', begin);
        this.input.once('pointerdown', begin);
    }
}

// الأزرار تنقرا من مكانها على الكيبورد (event.code)، مو من الحرف المكتوب:
// لو كيبورد اللاعب عربي، زر E يكتب "ث" وكود الحرف يختلف (خصوصاً في Safari على ماك).
// Phaser يقرا event.keyCode، فنصلّحه قبل ما يوصله (capture على window يشتغل قبل Phaser)
const KEY_BY_CODE = {
    KeyE: 69, KeyM: 77,
    Digit1: 49, Digit2: 50, Digit3: 51, Digit4: 52, Digit5: 53,
};
for (const type of ['keydown', 'keyup']) {
    window.addEventListener(type, (event) => {
        const keyCode = KEY_BY_CODE[event.code];
        if (keyCode && event.keyCode !== keyCode) {
            try { Object.defineProperty(event, 'keyCode', { value: keyCode }); } catch (e) { /* نخليه زي ما هو */ }
        }
    }, true);
}

let started = false;
function startGame() {
    if (started) return;
    started = true;
    // StartScene تنفتح من GameScene وتنرسم فوقها (بعدها في القائمة)
    config.scene = [GameScene, StartScene];
    const game = new Phaser.Game(config);

    // البكسل الحاد (pixelated) بس لما اللعبة بحجمها أو أكبر. لو النافذة أصغر من 800×450،
    // التصغير الحاد يشيل صفوف بكسل كاملة (الحروف تتكسّر ونقاطها تضيع)، فنخليه ناعم
    const sharpWhenBig = () => {
        const big = game.scale.displaySize.width >= config.scale.width;
        game.canvas.style.imageRendering = big ? 'pixelated' : 'auto';
    };
    game.events.once('ready', () => {
        sharpWhenBig();
        game.scale.on('resize', sharpWhenBig);
    });
}

document.fonts.load('400 16px Tajawal', 'ي').then(startGame);
setTimeout(startGame, 1500);
