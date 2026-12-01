// نموذج اليوم الأول والثاني: قرية رمادية + العطار + نظام الحوار

class GameScene extends Phaser.Scene {
    constructor() {
        super({ key: 'GameScene' });
    }

    preload() {
        // يحمّل ملف الحوارات قبل ما تبدأ اللعبة
        this.load.json('dialogues', 'src/dialogues.json');
    }

    create() {
        const W = this.scale.width;
        const H = this.scale.height;

        // بيانات الحوارات
        this.dialogues = this.cache.json.get('dialogues');

        // حالة الحوار
        this.dialogueOpen = false;
        this.dialogueLine  = 0;
        this.dialogueNpc   = null;
        this.tooltipSeen   = false; // بعد أول ضغطة E، لا تظهر "كلام" لأي شخص

        // ===  خلفية ===
        this.cameras.main.setBackgroundColor('#9a9a9a');

        // الأرض
        const ground = this.add.rectangle(W / 2, H - 24, W, 48, 0x6b6b6b);
        this.physics.add.existing(ground, true); // ثابت لا يتحرك

        // مباني القرية
        this.buildVillage(W, H);

        // === العطار (NPC) ===
        // y = H-68 عشان قاع المستطيل يلمس الأرض (H-48)
        this.attar = this.add.rectangle(460, H - 68, 24, 40, 0x444444);

        // تلميح "كلام [E]" — يظهر أول مرة فقط
        this.attarTooltip = this.add.text(
            this.attar.x,
            this.attar.y - 26,
            'كلام  [E]',
            {
                fontFamily: 'Cairo',
                fontSize: '15px',
                color: '#ffffff',
                rtl: true,
                backgroundColor: 'rgba(0,0,0,0.65)',
                padding: { x: 8, y: 4 },
            }
        ).setOrigin(0.5, 1).setDepth(5).setVisible(false);

        // === البطل ===
        this.player = this.add.rectangle(W - 60, H - 92, 28, 44, 0x222222);
        this.physics.add.existing(this.player);
        this.player.body.setCollideWorldBounds(true);
        this.physics.add.collider(this.player, ground);

        // === واجهة المستخدم ===
        this.add.text(W - 12, 12, 'البطارية ١٪', {
            fontFamily: 'Cairo',
            fontSize: '18px',
            color: '#1a1a1a',
            rtl: true,
            backgroundColor: 'rgba(255,255,255,0.3)',
            padding: { x: 6, y: 3 },
        }).setOrigin(1, 0);

        this.add.text(W / 2, 12, 'القرية الرمادية', {
            fontFamily: 'Cairo',
            fontSize: '22px',
            color: '#1a1a1a',
            rtl: true,
        }).setOrigin(0.5, 0);

        // تلميح الأزرار — أكبر من قبل، يشمل E
        this.add.text(W - 12, H - 12,
            'الأسهم ← → للمشي   مسافة للقفز   E للكلام', {
            fontFamily: 'Cairo',
            fontSize: '18px',
            color: '#1a1a1a',
            rtl: true,
        }).setOrigin(1, 1);

        // === صندوق الحوار ===
        this.createDialogueBox(W, H);

        // === الأزرار ===
        this.cursors = this.input.keyboard.createCursorKeys();
        this.eKey    = this.input.keyboard.addKey(
            Phaser.Input.Keyboard.KeyCodes.E
        );
    }

    buildVillage(W, H) {
        // [مركز x، العرض، الارتفاع]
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
            this.add.rectangle(cx, cy, bw, bh, 0x737373);
            this.add.rectangle(cx, cy - 10, 22, 22, 0x9a9a9a);
        }
    }

    createDialogueBox(W, H) {
        const boxH   = 115;
        const boxTop = H - 5 - boxH;  // = 330
        const textX  = W - 24;        // الحد الأيمن للنص

        // خلفية الصندوق
        this.dlgBg = this.add.rectangle(
            W / 2, boxTop + boxH / 2, W - 40, boxH, 0x1a1a1a
        ).setAlpha(0.92).setStrokeStyle(1, 0x666666).setDepth(20).setVisible(false);

        // اسم الشخصية — أعلى الصندوق
        this.dlgName = this.add.text(textX, boxTop + 10, '', {
            fontFamily: 'Cairo',
            fontSize: '15px',
            color: '#c8a96e',
            rtl: true,
        }).setOrigin(1, 0).setDepth(21).setVisible(false);

        // نص الحوار
        this.dlgText = this.add.text(textX, boxTop + 36, '', {
            fontFamily: 'Cairo',
            fontSize: '18px',
            color: '#f0ede8',
            rtl: true,
            wordWrap: { width: W - 72 },
        }).setOrigin(1, 0).setDepth(21).setVisible(false);

        // تلميح الاستمرار — أسفل يمين الصندوق
        this.dlgHint = this.add.text(textX, H - 10, '', {
            fontFamily: 'Cairo',
            fontSize: '13px',
            color: '#888888',
            rtl: true,
        }).setOrigin(1, 1).setDepth(21).setVisible(false);
    }

    openDialogue(npcKey) {
        const npc         = this.dialogues[npcKey];
        this.dialogueOpen = true;
        this.dialogueNpc  = npcKey;
        this.dialogueLine = 0;
        this.tooltipSeen  = true; // من الآن، لا "كلام" لأي شخص

        this.dlgName.setText(npc.name);
        this.dlgText.setText(npc.lines[0]);
        this.dlgHint.setText(
            npc.lines.length === 1 ? 'E للإغلاق' : 'E للمتابعة'
        );

        this.dlgBg.setVisible(true);
        this.dlgName.setVisible(true);
        this.dlgText.setVisible(true);
        this.dlgHint.setVisible(true);
    }

    advanceDialogue() {
        const npc = this.dialogues[this.dialogueNpc];
        this.dialogueLine++;

        if (this.dialogueLine < npc.lines.length) {
            this.dlgText.setText(npc.lines[this.dialogueLine]);
            const isLast = this.dialogueLine === npc.lines.length - 1;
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

    update() {
        const body            = this.player.body;
        const { left, right, space } = this.cursors;

        // إذا الحوار مفتوح: أوقف البطل واستمع لـ E فقط
        if (this.dialogueOpen) {
            body.setVelocityX(0);
            if (Phaser.Input.Keyboard.JustDown(this.eKey)) {
                this.advanceDialogue();
            }
            return;
        }

        // حركة أفقية
        if (left.isDown) {
            body.setVelocityX(-200);
        } else if (right.isDown) {
            body.setVelocityX(200);
        } else {
            body.setVelocityX(0);
        }

        // قفز
        if (Phaser.Input.Keyboard.JustDown(space) && body.blocked.down) {
            body.setVelocityY(-440);
        }

        // هل البطل قريب من العطار؟
        const dist      = Phaser.Math.Distance.Between(
            this.player.x, this.player.y,
            this.attar.x,  this.attar.y
        );
        const nearAttar = dist < 70;

        // تلميح "كلام [E]" — أول مرة فقط
        this.attarTooltip.setVisible(nearAttar && !this.tooltipSeen);

        // E لفتح الحوار
        if (Phaser.Input.Keyboard.JustDown(this.eKey) && nearAttar) {
            this.openDialogue('attar');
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

document.fonts.load('400 16px Cairo').then(startGame);
setTimeout(startGame, 1500);
