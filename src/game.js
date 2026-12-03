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

// ألوان مشتقة للعالم (مو ألوان نقش — النقش يرجع بس بعد الطبخ)
const EARTH = 0xA8834F;   // خوص أغمق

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

        this.dialogues   = this.cache.json.get('dialogues');
        this.dialogueOpen = false;
        this.dialogueLine = 0;
        this.dialogueNpc  = null;

        // العالم أعرض من الشاشة — الكاميرا تمشي مع البطل
        const WORLD_W = 2400;
        this.worldW = WORLD_W;
        this.physics.world.setBounds(0, 0, WORLD_W, H);
        this.cameras.main.setBounds(0, 0, WORLD_W, H);
        this.cameras.main.setBackgroundColor(COLORS.gray);

        // رجوع الألوان بالمجموعات: groupMix[n] من 0 (رمادي) إلى 1 (لونها الكامل)
        // كل شي يتلوّن يتسجل في tintables: { obj, from, to, group }
        this.groupMix  = [0, 0, 0, 0];
        this.tintables = [];

        // الطبيعة بالبكسل: سما، شمس، سحب، جبال فيفا، أرض خضرا، تراب، نخل (مجموعة ٠)
        this.createNature(W, H);

        // الأرض للفيزياء بس (مخفية) — شكلها ينرسم في createNature
        const ground = this.add.rectangle(WORLD_W / 2, H - 24, WORLD_W, 48, 0x000000)
            .setVisible(false);
        this.physics.add.existing(ground, true);

        this.buildVillage(H);

        // === اختبار القدر (مؤقت) ===
        this.potColored = false;
        this.potGraphics = this.add.graphics();
        this.potLabel = this.add.text(308, H - 90, 'C للتبديل | رمادي', {
            fontFamily: 'Tajawal',
            fontSize: '14px',
            color: '#ffffff',
            rtl: true,
            backgroundColor: 'rgba(0,0,0,0.6)',
            padding: { x: 5, y: 3 },
        }).setOrigin(0.5, 1).setDepth(2);
        this.drawPot(H);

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
        this.addNpc('attar',      460,  40, 0x444444);
        this.addNpc('butcher',    772,  44, 0x3a3a3a);
        this.addNpc('baker',      980,  36, 0x505050);
        this.addNpc('woodcutter', 2010, 42, 0x404040);
        this.addNpc('grandma',    2200, 34, 0x555555);   // آخر القرية يمين، قدام بيتها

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
        this.addItem('cardamom', 'attar',      1372, gy - 30);  // على بسطة السوق
        this.addItem('knife',    'butcher',    1962, gy - 22);  // على كومة الحطب
        this.addItem('rope',     'woodcutter', 1590, gy);       // على الأرض بين البيوت
        this.addItem('ember',    'baker',      2088, gy);       // جنب نار رجال الحطب

        // تلميح "خذ [E]" — واحد مشترك، يطلع فوق الغرض اللي جنبك
        this.pickTooltip = this.makeTooltip(this.dialogues.messages.pickHint);

        // البطل — يبدأ يسار القرية
        this.player = this.add.rectangle(60, H - 92, 28, 44, 0x222222);
        this.physics.add.existing(this.player);
        this.player.body.setCollideWorldBounds(true);
        this.physics.add.collider(this.player, ground);
        this.cameras.main.startFollow(this.player, true, 0.1, 0.1);

        // واجهة — setScrollFactor(0) يثبّتها على الشاشة لما الكاميرا تتحرك
        this.add.text(12, 12, 'البطارية ١٪', {
            fontFamily: 'Tajawal',
            fontSize: '18px',
            color: '#1a1a1a',
            rtl: true,
            backgroundColor: 'rgba(255,255,255,0.3)',
            padding: { x: 6, y: 3 },
        }).setOrigin(0, 0).setScrollFactor(0);

        this.add.text(W / 2, 12, 'القرية الرمادية', {
            fontFamily: 'Tajawal',
            fontSize: '22px',
            color: '#1a1a1a',
            rtl: true,
            backgroundColor: 'rgba(243,238,230,0.8)',   // خلفية فاتحة: السما فوق غامقة
            padding: { x: 8, y: 6 },
        }).setOrigin(0.5, 0).setScrollFactor(0);

        // تلميح الأزرار — 22px
        this.add.text(W - 12, H - 12,
            'الأسهم ← → للمشي   مسافة للقفز   E للكلام', {
            fontFamily: 'Tajawal',
            fontSize: '22px',
            color: '#1a1a1a',
            rtl: true,
            backgroundColor: 'rgba(255,255,255,0.35)',
            padding: { x: 6, y: 3 },
        }).setOrigin(1, 1).setScrollFactor(0);

        this.createIngredientList(W);
        this.createReturnHint(W);

        // طبقة الوميض (بيضاء وشفافة لين ينجمع مكون)
        this.flash = this.add.rectangle(W / 2, H / 2, W, H, 0xffffff)
            .setScrollFactor(0).setDepth(30).setAlpha(0);
        this.createDialogueBox(W, H);

        this.cursors = this.input.keyboard.createCursorKeys();
        this.eKey    = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.E);
        this.cKey    = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.C);

        // === زر تجربة مؤقت: N يظهر/يخفي النقوش (بعدين تطلع مع موجة الألوان) ===
        this.input.keyboard.on('keydown-N', () => {
            this.patternGfx.setVisible(!this.patternGfx.visible);
        });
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

    // يرسم السوق والحطب والنار بدرجة لون مجموعة ٢
    drawPlaces() {
        const gy = this.scale.height - 48;
        const g  = this.placesGfx;
        const c  = (gray, color) => mixColor(gray, color, this.groupMix[2]);
        g.clear();
        g.lineStyle(2, COLORS.black);

        // بسطة السوق: طاولة وعمودين ومظلة
        g.fillStyle(c(0x7a7a7a, COLORS.palm));
        g.fillRect(1325, gy - 30, 80, 30);  g.strokeRect(1325, gy - 30, 80, 30);   // الطاولة
        g.fillStyle(c(0x5a5a5a, EARTH));
        g.fillRect(1327, gy - 80, 5, 50);   g.strokeRect(1327, gy - 80, 5, 50);    // عمود يسار
        g.fillRect(1398, gy - 80, 5, 50);   g.strokeRect(1398, gy - 80, 5, 50);    // عمود يمين
        g.fillStyle(c(0xb0b0b0, COLORS.red));
        g.fillTriangle(1315, gy - 78, 1365, gy - 100, 1415, gy - 78);               // المظلة
        g.strokeTriangle(1315, gy - 78, 1365, gy - 100, 1415, gy - 78);

        // كومة حطب رجال الحطب
        g.fillStyle(c(0x6e6e6e, EARTH));
        for (let i = 0; i < 3; i++) {
            g.fillRect(1945, gy - 8 - i * 7, 46 - i * 8, 7);
            g.strokeRect(1945, gy - 8 - i * 7, 46 - i * 8, 7);
        }

        // نار رجال الحطب: حجار وشعلة
        g.fillStyle(0x666666);
        g.fillEllipse(2050, gy - 4, 12, 8);
        g.fillEllipse(2070, gy - 4, 12, 8);
        g.fillStyle(c(0x888888, COLORS.yellow));
        g.fillTriangle(2048, gy - 4, 2060, gy - 30, 2072, gy - 4);
        g.strokeTriangle(2048, gy - 4, 2060, gy - 30, 2072, gy - 4);
    }

    // تنادى مع كل مكون ينجمع: المجموعة الجاية تتلوّن خلال ثانية، مع وميض خفيف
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

        // وميض: طبقة بيضاء خفيفة فوق الشاشة تختفي خلال ثانية
        this.flash.setAlpha(0.35);
        this.tweens.add({ targets: this.flash, alpha: 0, duration: 1000, ease: 'Quad.easeOut' });
    }

    // يطبّق درجة المجموعة على أشياءها — يعيد رسم اللي يخصها بس (أخف على الجهاز)
    applyColorMix(group) {
        for (const t of this.tintables) {
            if (t.group === group) t.obj.setFillStyle(mixColor(t.from, t.to, this.groupMix[group]));
        }
        if (group === 0) this.drawNature();
        if (group === 1 || group === 3) this.drawVillage();
        if (group === 2) this.drawPlaces();
    }

    // يضيف غرض في القرية — key: اسمه، owner: الشخص اللي يطلبه
    // الرسمة تطلع لفوق من (x, y) — y قاعدة الغرض
    addItem(key, owner, x, y) {
        const g = this.add.graphics({ x, y }).setDepth(3);
        g.lineStyle(2, COLORS.black);
        let h;   // ارتفاع الرسمة — عشان تلميح "خذ [E]" يطلع فوقها

        if (key === 'cardamom') {          // كيس هيل: كيس منفوخ ورقبة مربوطة
            g.fillStyle(0xb0b0b0);
            g.fillRoundedRect(-12, -22, 24, 22, 6);  g.strokeRoundedRect(-12, -22, 24, 22, 6);
            g.fillRect(-5, -29, 10, 8);              g.strokeRect(-5, -29, 10, 8);     // الرقبة
            g.lineStyle(3, COLORS.black);
            g.strokeLineShape(new Phaser.Geom.Line(-7, -24, 7, -24));                   // الربطة
            h = 29;
        } else if (key === 'knife') {      // سكين: نصل مدبب ومقبض أسود
            g.fillStyle(0xd8d8d8);
            g.fillTriangle(-22, -4, 8, -11, 8, 0);  g.strokeTriangle(-22, -4, 8, -11, 8, 0);
            g.fillStyle(COLORS.black);
            g.fillRoundedRect(8, -9, 16, 8, 2);
            h = 11;
        } else if (key === 'rope') {       // حبل ملفوف: لفتين
            g.lineStyle(5, 0x707070);
            g.strokeCircle(0, -14, 12);
            g.strokeCircle(0, -14, 5);
            g.lineStyle(2, COLORS.black);
            g.strokeCircle(0, -14, 15);
            h = 29;
        } else if (key === 'ember') {      // جمرة: حجر مدوّر بشقوق
            g.fillStyle(0x8a8a8a);
            g.fillCircle(0, -10, 10);  g.strokeCircle(0, -10, 10);
            g.lineStyle(2, 0x5a5a5a);
            g.strokeLineShape(new Phaser.Geom.Line(-5, -13, 2, -8));
            g.strokeLineShape(new Phaser.Geom.Line(2, -8, 6, -12));
            h = 20;
        }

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
        for (let x = 0; x < 430; x++) {
            const yy = ry(Math.floor(96 + Math.sin(x * 0.035 + 1) * 10 + Math.sin(x * 0.011) * 8));
            px(mt, mtFill, x, yy, 1, hz - yy + 1);
            px(mt, mtTop,  x, yy, 1, 1);
        }

        // --- التلال الخضرا (قريبة): yy = 108 + sin(x·.05+.4)·5 + sin(x·.02+2)·4 ---
        const hl = n.hills;
        hl.clear();
        const hlFill = col(hexInt('#3f8a4a')), hlTop = col(hexInt('#5aa35a'));
        const hlBottom = ry(118 + 4);
        for (let x = 0; x < 590; x++) {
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
        px(ld, col(hexInt('#d2b07a')), 0, ry(146), COLS, G - ry(146));

        // --- التراب: ٤ شرايط (كل وحدة ٤ صفوف بدل ٨)، وخط أسود فوق، ونقط عشوائية ثابتة ---
        const gr = n.ground;
        gr.clear();
        const worldCols = this.worldW / PX;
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
            [490, 40, 50],
            [563, 30, 46],
            [633, 34, 54],
            [757, 44, 50],
        ];
        this.villageGfx = this.add.graphics();
        this.patternGfx = this.add.graphics().setVisible(false);   // النقوش: مخفية لين نهاية الطبخ
        this.drawVillage();
        this.drawPatterns();
    }

    // يرسم البيوت بدرجة لون المجموعات الحالية (يتعاد رسمه مع رجوع الألوان)
    drawVillage() {
        const g   = this.villageGfx;
        const y0  = (this.scale.height - 48) / PX;   // 134
        const m1  = this.groupMix[1];                // الأبواب والشبابيك
        const m3  = this.groupMix[3];                // حواف البيوت (الشرفات)
        const doorColors = [COLORS.blue, COLORS.red, COLORS.green, COLORS.blue];
        g.clear();

        this.houses.forEach(([cx, w, h], i) => {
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
        const y0 = (this.scale.height - 48) / PX;
        g.clear();
        let c = 0;   // عدّاد الألوان عشان تتناوب

        this.houses.forEach(([cx, w, h]) => {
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
        // صندوق صغير على قد سطرين — نازل لأسفل عشان الشخصيات تبان فوقه
        const boxH   = 80;
        const boxTop = H - boxH;   // 370 — رأس الشخصيات (358-362) يبان فوقه
        const rX     = W - 24;

        this.dlgBg = this.add.rectangle(
            W / 2, boxTop + boxH / 2, W - 36, boxH, 0x1a1a1a
        ).setAlpha(0.93).setStrokeStyle(1, 0x555555).setDepth(20).setScrollFactor(0).setVisible(false);

        this.dlgName = this.add.text(rX, boxTop + 8, '', {
            fontFamily: 'Tajawal',
            fontSize: '14px',
            color: '#c8a96e',
            rtl: true,
            padding: { x: 4, y: 4 },
        }).setOrigin(1, 0).setDepth(21).setScrollFactor(0).setVisible(false);

        this.dlgText = this.add.text(rX, boxTop + 30, '', {
            fontFamily: 'Tajawal',
            fontSize: '17px',
            color: '#f0ede8',
            rtl: true,
            wordWrap: { width: W - 72 },
            padding: { x: 4, y: 6 },
        }).setOrigin(1, 0).setDepth(21).setScrollFactor(0).setVisible(false);

        this.dlgHint = this.add.text(rX, H - 7, '', {
            fontFamily: 'Tajawal',
            fontSize: '12px',
            color: '#888888',
            rtl: true,
            padding: { x: 4, y: 4 },
        }).setOrigin(1, 1).setDepth(21).setScrollFactor(0).setVisible(false);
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
        this.ingredientUi.setVisible(true);
    }

    // يعلّم خانة المكون — تنادى لما الشخص يعطيك مكونه
    collectIngredient(key) {
        if (this.collected[key]) return;
        this.collected[key] = true;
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

    // يضيف شخص في القرية: مستطيل مؤقت، قاعه على الأرض
    addNpc(key, x, height, color) {
        const groundTop = this.scale.height - 48;
        const sprite = this.add.rectangle(x, groundTop - height / 2, 24, height, color)
            .setStrokeStyle(2, COLORS.black);
        // كل شخص له تلميح "كلام [E]" خاص فيه، يختفي بعد أول كلام معه هو
        const tooltip = this.makeTooltip('كلام  [E]')
            .setPosition(x, groundTop - height - 6);
        this.npcs.push({ key, sprite, tooltip, talked: false });
    }

    // أقرب شخص للبطل في مدى الكلام، أو null
    nearestNpc() {
        let best = null;
        let bestDist = 70;
        for (const npc of this.npcs) {
            const d = Phaser.Math.Distance.Between(
                this.player.x, this.player.y, npc.sprite.x, npc.sprite.y
            );
            if (d < bestDist) { best = npc; bestDist = d; }
        }
        return best;
    }

    // وش يقول الشخص الحين — حسب حالة المهمة
    talkTo(npcKey) {
        if (npcKey === 'grandma') {
            if (!this.questStarted) {
                this.openDialogue('grandma', 'intro', () => {
                    this.questStarted = true;
                    this.showIngredientList();
                });
            } else if (this.allCollected) {
                // جبت الأربعة: كلام جديد، وتختفي الرسالة والسهم
                this.openDialogue('grandma', 'return', () => {
                    this.returned = true;
                    this.returnMsg.setVisible(false);
                    this.grandmaArrow.setVisible(false);
                    // بكرة: هنا تبدأ لعبة الحش
                });
            } else {
                this.openDialogue('grandma', 'waiting');
            }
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
        const npc          = this.dialogues[npcKey];
        this.dialogueLines = npc[stateKey];
        this.dialogueDone  = onDone || null;
        this.dialogueOpen  = true;
        this.dialogueNpc   = npcKey;
        this.dialogueLine  = 0;

        // هذا الشخص انكلّم — تلميحه ما يرجع
        const who = this.npcs.find(n => n.key === npcKey);
        if (who) {
            who.talked = true;
            who.tooltip.setVisible(false);
        }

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
        this.dlgText.setText(text);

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

    drawPot(H) {
        if (H === undefined) H = this.scale.height;
        const g  = this.potGraphics;
        g.clear();

        const c   = this.potColored;
        const COL = c ? {
            rim:       0xc8a97a,
            body:      0xb5956a,
            handles:   0x9a7a52,
            belt:      0x8b5e3c,
            food:      0x8b3a2a,
            fireOuter: 0xff6600,
            fireInner: 0xffdd00,
            stone:     0x7a6a56,
        } : {
            rim:       0xb8b8b8,  // فاتح   ← بيج
            body:      0x909090,  // وسط    ← بني حجري
            handles:   0x787878,  // غامق   ← بني غامق
            belt:      0x606060,  // داكن   ← بني داكن
            food:      0x444444,  // قاتم   ← داخل القدر
            fireOuter: 0x787878,  // رمادي متوسط (مش أبيض)
            fireInner: 0x888888,  // رمادي متوسط أفتح قليلاً
            stone:     0x666666,  // غامق   ← حجر داكن
        };

        // الحجم نصف طول البطل تقريباً (البطل 44px ← القدر ~22px)
        const gndY = H - 48;      // سطح الأرض
        const px   = 308;         // بين البيت الثاني (x≤270) والثالث (x≥348)
        const py   = gndY - 19;   // قاع القدر يلمس رؤوس الحجار

        // ١ — الحجار الثلاثة على الأرض (تُرسم أول)
        g.fillStyle(COL.stone);
        g.fillEllipse(px - 11, gndY - 4, 11, 7);  // يسار
        g.fillEllipse(px + 11, gndY - 4, 11, 7);  // يمين
        g.fillEllipse(px,      gndY - 5,  8, 6);  // وسط (أصغر)

        // ٢ — شعلات صغيرة بين الحجار (تُرسم قبل القدر فتختفي تحته)
        const ft = gndY - 16;  // رأس الشعلة (يقع تحت القدر، مخفي)
        g.fillStyle(COL.fireInner);
        g.fillTriangle(px - 7, gndY - 2, px - 3, ft,     px + 1, gndY - 2);
        g.fillStyle(COL.fireOuter);
        g.fillTriangle(px - 2, gndY - 2, px + 2, ft - 4, px + 6, gndY - 2);
        g.fillStyle(COL.fireInner);
        g.fillTriangle(px - 4, gndY - 2, px,     ft - 2, px + 4, gndY - 2);

        // ٣ — جسم القدر (شبه منحرف ~22px ارتفاعاً)
        g.fillStyle(COL.body);
        g.fillPoints([
            { x: px - 13, y: py - 11 },
            { x: px + 13, y: py - 11 },
            { x: px + 10, y: py + 11 },
            { x: px - 10, y: py + 11 },
        ], true);

        // ٤ — الحافة العلوية
        g.fillStyle(COL.rim);
        g.fillRect(px - 14, py - 15, 28, 4);

        // ٥ — الأكل داخل الفتحة
        g.fillStyle(COL.food);
        g.fillEllipse(px, py - 11, 20, 6);

        // ٦ — الحزام البارز
        g.fillStyle(COL.belt);
        g.fillRect(px - 12, py - 1, 24, 4);

        // ٧ — اليدان
        g.fillStyle(COL.handles);
        g.fillRect(px - 20, py - 5, 8, 8);  // يسار
        g.fillRect(px + 12, py - 5, 8, 8);  // يمين
    }

    update() {
        const body = this.player.body;
        const { left, right, space } = this.cursors;

        if (Phaser.Input.Keyboard.JustDown(this.cKey)) {
            this.potColored = !this.potColored;
            this.potLabel.setText('C للتبديل | ' + (this.potColored ? 'ملوّن' : 'رمادي'));
            this.drawPot();
        }

        if (this.dialogueOpen) {
            body.setVelocityX(0);
            if (Phaser.Input.Keyboard.JustDown(this.eKey)) {
                this.advanceDialogue();
            }
            return;
        }

        if (left.isDown)       { body.setVelocityX(-200); }
        else if (right.isDown) { body.setVelocityX(200);  }
        else                   { body.setVelocityX(0);    }

        if (Phaser.Input.Keyboard.JustDown(space) && body.blocked.down) {
            body.setVelocityY(-440);
        }

        const near = this.nearestNpc();
        const item = this.nearestPickableItem();

        // "كلام [E]" فوق أي شخص قريب ما انكلّم للحين
        for (const npc of this.npcs) {
            npc.tooltip.setVisible(npc === near && !npc.talked && !item);
        }

        // "خذ [E]" فوق الغرض لو صاحبه طلبه
        if (item) {
            this.pickTooltip.setPosition(item.x, item.y - item.h - 6).setVisible(true);
        } else {
            this.pickTooltip.setVisible(false);
        }

        // E: الغرض أول (لو فيه)، بعدين الكلام
        if (Phaser.Input.Keyboard.JustDown(this.eKey)) {
            if (item)      this.pickUp(item);
            else if (near) this.talkTo(near.key);
        }
    }
}

const config = {
    type: Phaser.AUTO,
    width: 800,
    height: 450,
    parent: 'game-container',
    roundPixels: true,   // الكاميرا ما توقف بين بكسلين — البكسل يبقى حاد
    physics: {
        default: 'arcade',
        arcade: { gravity: { y: 700 }, debug: false },
    },
    scene: [GameScene],
};

let started = false;
function startGame() {
    if (started) return;
    started = true;
    new Phaser.Game(config);
}

document.fonts.load('400 16px Tajawal', 'ي').then(startGame);
setTimeout(startGame, 1500);
