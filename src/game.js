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
        this.tooltipSeen  = false;

        // العالم أعرض من الشاشة — الكاميرا تمشي مع البطل
        const WORLD_W = 2400;
        this.worldW = WORLD_W;
        this.physics.world.setBounds(0, 0, WORLD_W, H);
        this.cameras.main.setBounds(0, 0, WORLD_W, H);
        this.cameras.main.setBackgroundColor(COLORS.gray);

        // الأرض: رمادي غامق مع خط أسود فوقها
        const ground = this.add.rectangle(WORLD_W / 2, H - 24, WORLD_W, 48, 0x6b6b6b);
        this.physics.add.existing(ground, true);
        this.add.rectangle(WORLD_W / 2, H - 48, WORLD_W, 3, COLORS.black);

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

        // العطار — قاعه يلمس الأرض (H-48)
        this.attar = this.add.rectangle(460, H - 68, 24, 40, 0x444444);

        // تلميح "كلام [E]" — أول مرة فقط
        this.attarTooltip = this.add.text(
            this.attar.x,
            this.attar.y - 26,
            'كلام  [E]',
            {
                fontFamily: 'Tajawal',
                fontSize: '15px',
                color: '#ffffff',
                rtl: true,
                backgroundColor: 'rgba(0,0,0,0.65)',
                padding: { x: 8, y: 4 },
            }
        ).setOrigin(0.5, 1).setDepth(5).setVisible(false);

        // البطل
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
            padding: { x: 4, y: 6 },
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

        this.createDialogueBox(W, H);

        this.cursors = this.input.keyboard.createCursorKeys();
        this.eKey    = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.E);
        this.cKey    = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.C);
    }

    buildVillage(H) {
        // [مركز x, العرض, الارتفاع] — آخر بيت (يمين) بيت الجدة
        const buildings = [
            [80,   90,  130],
            [220,  100, 160],
            [390,  85,  140],
            [545,  95,  120],
            [680,  80,  150],
            [880,  110, 140],
            [1070, 90,  170],
            [1260, 100, 130],
            [1470, 120, 150],
            [1690, 90,  140],
            [1900, 100, 160],
            [2270, 130, 150],
        ];
        const groundTop = H - 48;
        for (const [cx, bw, bh] of buildings) {
            const cy = groundTop - bh / 2;
            // الجدار: أبيض الجص بخط أسود — بدون نقش (العالم رمادي)
            this.add.rectangle(cx, cy, bw, bh, COLORS.plaster)
                .setStrokeStyle(2, COLORS.black);
            // حافة السطح
            this.add.rectangle(cx, groundTop - bh - 3, bw + 8, 6, COLORS.plaster)
                .setStrokeStyle(2, COLORS.black);
            // شباك
            this.add.rectangle(cx, cy - bh / 4, 20, 20, COLORS.gray)
                .setStrokeStyle(2, COLORS.black);
            // باب
            this.add.rectangle(cx, groundTop - 18, 22, 36, 0x6b6b6b)
                .setStrokeStyle(2, COLORS.black);
        }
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

    // npcKey: مين يتكلم (attar, grandma...)
    // stateKey: أي مجموعة كلام (idle, request, waiting, thanks, intro, return)
    openDialogue(npcKey, stateKey) {
        const npc          = this.dialogues[npcKey];
        this.dialogueLines = npc[stateKey];
        this.dialogueOpen  = true;
        this.dialogueNpc   = npcKey;
        this.dialogueLine  = 0;
        this.tooltipSeen   = true;

        // إخفاء التلميح فور فتح الحوار
        this.attarTooltip.setVisible(false);

        this.dlgName.setText(npc.name);
        this.dlgText.setText(this.dialogueLines[0]);
        this.dlgHint.setText(
            this.dialogueLines.length === 1 ? 'E للإغلاق' : 'E للمتابعة'
        );

        this.dlgBg.setVisible(true);
        this.dlgName.setVisible(true);
        this.dlgText.setVisible(true);
        this.dlgHint.setVisible(true);
    }

    advanceDialogue() {
        const lines = this.dialogueLines;
        this.dialogueLine++;

        if (this.dialogueLine < lines.length) {
            this.dlgText.setText(lines[this.dialogueLine]);
            const isLast = this.dialogueLine === lines.length - 1;
            this.dlgHint.setText(isLast ? 'E للإغلاق' : 'E للمتابعة');
        } else {
            this.dialogueOpen = false;
            this.dialogueNpc  = null;
            this.dlgBg.setVisible(false);
            this.dlgName.setVisible(false);
            this.dlgText.setVisible(false);
            this.dlgHint.setVisible(false);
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

        const dist = Phaser.Math.Distance.Between(
            this.player.x, this.player.y,
            this.attar.x,  this.attar.y
        );
        const nearAttar = dist < 70;

        this.attarTooltip.setVisible(nearAttar && !this.tooltipSeen);

        if (Phaser.Input.Keyboard.JustDown(this.eKey) && nearAttar) {
            this.openDialogue('attar', 'idle');
        }
    }
}

const config = {
    type: Phaser.AUTO,
    width: 800,
    height: 450,
    parent: 'game-container',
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
