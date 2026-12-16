import p5 from "p5";

// 흩어져 떠다니던 점들이, 입력한 영어 단어 모양으로 모여듭니다.
// - Enter: 단어로 모이기 (다른 단어를 입력하면 바로 새 글자로 이동)
// - 입력창 비우기: 다시 흩어짐
// - 마우스: 근처의 점을 밀어냄
export default function particleText(p: p5) {
    const W = 720;
    const H = 480;
    const COUNT = 1600;
    const MAX_LEN = 12;
    const MOUSE_RADIUS = 60;

    let particles: Particle[] = [];

    p.setup = () => {
        const cnv = p.createCanvas(W, H);
        p.colorMode(p.HSB, 360, 100, 100, 100);
        particles = Array.from({ length: COUNT }, () => new Particle());

        const input = p.createInput("");
        const holder = cnv.elt.parentElement;
        if (holder) input.parent(holder);
        input.attribute("maxlength", String(MAX_LEN));
        input.attribute("placeholder", "Type a word and press Enter");
        input.attribute("aria-label", "Word for the dots to form");
        input.style("display", "block");
        input.style("margin", "12px auto 0");
        input.style("width", "280px");
        input.style("padding", "8px 12px");
        input.style("font-size", "16px");
        input.style("text-align", "center");

        const el = input.elt as HTMLInputElement;
        el.addEventListener("input", () => {
            // 영어, 숫자, 공백, 기본 문장부호만 허용
            const cleaned = el.value.replace(/[^A-Za-z0-9 !?.,'&-]/g, "");
            if (cleaned !== el.value) el.value = cleaned;
            if (cleaned.trim() === "") formWord("");
        });
        el.addEventListener("keydown", (e) => {
            if (e.key === "Enter") formWord(el.value.trim());
        });
    };

    p.draw = () => {
        p.background(240, 30, 8);
        const t = p.millis() / 1000;
        const mouseIn =
            p.mouseX >= 0 && p.mouseX <= p.width && p.mouseY >= 0 && p.mouseY <= p.height;

        p.strokeCap(p.ROUND);
        for (const pt of particles) {
            if (mouseIn) pt.avoid(p.mouseX, p.mouseY);
            pt.update(t);
            pt.show();
        }
    };

    function formWord(word: string) {
        const targets = word ? samplePoints(word) : [];
        const order = p.shuffle(particles);
        order.forEach((pt, i) => pt.setTarget(targets[i] ?? null));
    }

    // 글자를 보이지 않는 버퍼에 그린 뒤 픽셀을 훑어 점의 목표 위치를 구함
    function samplePoints(word: string): p5.Vector[] {
        const g = p.createGraphics(W, H);
        g.pixelDensity(1);
        g.background(0);
        g.fill(255);
        g.noStroke();
        g.textFont("Helvetica, Arial, sans-serif");
        g.textStyle(p.BOLD);
        g.textAlign(p.CENTER, p.CENTER);

        // 화면 폭의 85% 안에 들어가도록 크기 조정
        let size = H * 0.55;
        g.textSize(size);
        const w = g.textWidth(word);
        if (w > W * 0.85) size *= (W * 0.85) / w;
        g.textSize(size);
        g.text(word, W / 2, H / 2);
        g.loadPixels();

        // 촘촘하게 훑은 뒤 무작위로 골라야 글자가 작아져도 가는 획이 사라지지 않음
        const points: p5.Vector[] = [];
        for (let y = 0; y < H; y += 2) {
            for (let x = 0; x < W; x += 2) {
                if (g.pixels[(y * W + x) * 4] > 128) points.push(p.createVector(x, y));
            }
        }
        g.remove();
        return p.shuffle(points).slice(0, COUNT);
    }

    class Particle {
        pos: p5.Vector;
        vel: p5.Vector;
        target: p5.Vector | null = null;
        stiffness: number;
        seed: number;
        hue: number;
        glow = 0; // 0 = 떠다님, 1 = 글자에 자리 잡음

        constructor() {
            this.pos = p.createVector(p.random(W), p.random(H));
            this.vel = p5.Vector.random2D().mult(p.random(0.2, 0.8));
            this.stiffness = p.random(0.04, 0.055);
            this.seed = p.random(1000);
            this.hue = p.random(360);
        }

        setTarget(target: p5.Vector | null) {
            this.target = target;
            if (!target) {
                // 흩어질 때 살짝 튕겨 나가게
                this.vel.add(p5.Vector.random2D().mult(p.random(2, 5)));
            }
        }

        avoid(mx: number, my: number) {
            const away = p.createVector(this.pos.x - mx, this.pos.y - my);
            const d = away.mag();
            if (d < 1 || d > MOUSE_RADIUS) return;
            away.setMag((1 - d / MOUSE_RADIUS) * 4);
            this.vel.add(away);
        }

        update(t: number) {
            if (this.target) {
                // 스프링: 감쇠를 강하게 줘서 거의 출렁이지 않고 단단하게 자리 잡음
                // 도착 후에는 노이즈로 제자리에서 숨쉬듯 떨림
                const bx = (p.noise(this.seed, t * 0.6) - 0.5) * 2;
                const by = (p.noise(this.seed + 50, t * 0.6) - 0.5) * 2;
                const force = p.createVector(
                    this.target.x + bx - this.pos.x,
                    this.target.y + by - this.pos.y,
                ).mult(this.stiffness);
                this.vel.add(force).mult(0.7);
                this.glow = p.lerp(this.glow, 1, 0.05);
            } else {
                // 노이즈 흐름을 따라 천천히 떠다님
                const angle = p.noise(this.pos.x * 0.003, this.pos.y * 0.003, t * 0.1) * p.TWO_PI * 2;
                this.vel.add(p5.Vector.fromAngle(angle).mult(0.05));
                this.vel.limit(this.vel.mag() > 1.5 ? this.vel.mag() * 0.96 : 1.5);
                this.glow = p.lerp(this.glow, 0, 0.03);
            }
            this.pos.add(this.vel);
            if (!this.target) this.wrap();
        }

        wrap() {
            if (this.pos.x < 0) this.pos.x += W;
            if (this.pos.x > W) this.pos.x -= W;
            if (this.pos.y < 0) this.pos.y += H;
            if (this.pos.y > H) this.pos.y -= H;
        }

        show() {
            // 떠다닐 땐 흐린 흰 점, 글자가 되면 점마다 조금씩 다른 색이 돎
            const hue = (this.hue + p.millis() * 0.02) % 360;
            p.stroke(hue, 45 * this.glow, 100, 45 + 50 * this.glow);
            p.strokeWeight(2 + this.glow * 1.5);
            p.point(this.pos.x, this.pos.y);
        }
    }
}
