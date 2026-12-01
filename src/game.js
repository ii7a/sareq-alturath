// نموذج اليوم الأول: تجربة النص العربي + بطل مؤقت (مستطيل) في قرية رمادية

class GameScene extends Phaser.Scene {
    constructor() {
        super({ key: 'GameScene' });
    }

    create() {
        const W = this.scale.width;
        const H = this.scale.height;

        // خلفية رمادية (العالم بعد ما سرق الناسخ الوصفة)
        this.cameras.main.setBackgroundColor('#9a9a9a');

        // الأرض
        const ground = this.add.rectangle(W / 2, H - 24, W, 48, 0x6b6b6b);
        this.physics.add.existing(ground, true); // true = جسم ثابت لا يتحرك

        // مباني القرية
        this.buildVillage(W, H);

        // البطل — مستطيل مؤقت، يبدأ من اليمين ويمشي لليسار باتجاه القرية
        this.player = this.add.rectangle(W - 60, H - 92, 28, 44, 0x222222);
        this.physics.add.existing(this.player); // جسم ديناميكي يتأثر بالجاذبية
        this.player.body.setCollideWorldBounds(true); // لا يخرج من حدود الشاشة

        // تصادم البطل مع الأرض
        this.physics.add.collider(this.player, ground);

        // === واجهة المستخدم بالعربي ===

        // مؤشر البطارية — أعلى اليمين
        this.add.text(W - 12, 12, 'البطارية ١٪', {
            fontFamily: 'Cairo',
            fontSize: '18px',
            color: '#1a1a1a',
            rtl: true,
            backgroundColor: 'rgba(255,255,255,0.3)',
            padding: { x: 6, y: 3 },
        }).setOrigin(1, 0);

        // اسم المشهد — أعلى الوسط
        this.add.text(W / 2, 12, 'القرية الرمادية', {
            fontFamily: 'Cairo',
            fontSize: '22px',
            color: '#1a1a1a',
            rtl: true,
        }).setOrigin(0.5, 0);

        // تلميح الأزرار — أسفل اليمين
        this.add.text(W - 12, H - 12, 'الأسهم ← → للمشي   مسافة للقفز', {
            fontFamily: 'Cairo',
            fontSize: '14px',
            color: '#1a1a1a',
            rtl: true,
        }).setOrigin(1, 1);

        // الأزرار
        this.cursors = this.input.keyboard.createCursorKeys();
    }

    buildVillage(W, H) {
        // مباني رمادية بأحجام مختلفة — مستطيلات مؤقتة قبل إضافة الرسم
        // [مركز x, العرض, الارتفاع]
        const buildings = [
            [80,  90, 130],
            [220, 100, 160],
            [390, 85,  140],
            [545, 95,  120],
            [680, 80,  150],
        ];

        const groundTop = H - 48;
        for (const [cx, bw, bh] of buildings) {
            const cy = groundTop - bh / 2;
            // جسم المبنى
            this.add.rectangle(cx, cy, bw, bh, 0x737373);
            // نافذة
            this.add.rectangle(cx, cy - 10, 22, 22, 0x9a9a9a);
        }
    }

    update() {
        const body = this.player.body;
        const { left, right, space } = this.cursors;

        // حركة أفقية
        if (left.isDown) {
            body.setVelocityX(-200);
        } else if (right.isDown) {
            body.setVelocityX(200);
        } else {
            body.setVelocityX(0); // يتوقف فوراً لما ترفعين إصبعك
        }

        // قفز — JustDown يمنع الاستمرار لو ضغطت مطوّل
        if (Phaser.Input.Keyboard.JustDown(space) && body.blocked.down) {
            body.setVelocityY(-440);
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

// نبدأ Phaser بعد ما يتحمّل خط Cairo (أو بعد ١.٥ ثانية كحد أقصى)
let started = false;
function startGame() {
    if (started) return;
    started = true;
    new Phaser.Game(config);
}

document.fonts.load('400 16px Cairo').then(startGame);
setTimeout(startGame, 1500);
