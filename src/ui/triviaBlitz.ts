import { sound } from '../audio';
import { getTriviaForEra } from '../data/triviaData';
import type { EraTriviaSet } from '../types';
import { confetti } from './confetti';

export interface TriviaBlitzCallbacks {
  onScoreDelta: (points: number) => void;
  onFinish: () => void;
}

export class TriviaBlitzController {
  private container: HTMLElement;
  private timerEl: HTMLElement;
  private timerFillEl: HTMLElement;
  private streakEl: HTMLElement;
  private scoreEl: HTMLElement;
  private titleEl: HTMLElement;
  private subEl: HTMLElement;
  private bodyEl: HTMLElement;

  private active = false;
  private intervalId: number | null = null;
  private nextQTimeout: number | null = null;
  private timeLeft = 20;
  private totalTime = 20;
  private qIdx = 0;
  private correctCount = 0;
  private streak = 0;
  private bestStreak = 0;
  private earnedPoints = 0;
  private locked = false;
  private currentSet: EraTriviaSet | null = null;
  private callbacks: TriviaBlitzCallbacks | null = null;

  constructor() {
    this.container = document.getElementById('trivia-screen')!;
    this.timerEl = document.getElementById('trivia-timer-text')!;
    this.timerFillEl = document.getElementById('trivia-timer-fill')!;
    this.streakEl = document.getElementById('trivia-streak-badge')!;
    this.scoreEl = document.getElementById('trivia-score-badge')!;
    this.titleEl = document.getElementById('trivia-title')!;
    this.subEl = document.getElementById('trivia-sub')!;
    this.bodyEl = document.getElementById('trivia-body')!;
  }

  public isActive(): boolean {
    return this.active;
  }

  public stop(): void {
    this.active = false;
    if (this.intervalId !== null) {
      window.clearInterval(this.intervalId);
      this.intervalId = null;
    }
    if (this.nextQTimeout !== null) {
      window.clearTimeout(this.nextQTimeout);
      this.nextQTimeout = null;
    }
    confetti.stop();
    this.container.classList.add('hidden');
  }

  public start(afterDestId: number, cb: TriviaBlitzCallbacks): void {
    this.stop();
    const set = getTriviaForEra(afterDestId);
    this.currentSet = set;
    this.callbacks = cb;
    this.active = true;
    this.totalTime = set.durationSeconds;
    this.timeLeft = set.durationSeconds;
    this.qIdx = 0;
    this.correctCount = 0;
    this.streak = 0;
    this.bestStreak = 0;
    this.earnedPoints = 0;
    this.locked = false;

    this.titleEl.textContent = set.title;
    this.subEl.textContent = set.subtitle;
    this.container.classList.remove('hidden');

    this.updateHeader();
    this.renderQuestion();

    sound.speak(`${set.title} ${set.subtitle}`, 'CHRONO-9', 'happy', 60);

    this.intervalId = window.setInterval(() => {
      if (!this.active) return;
      this.timeLeft = Math.max(0, this.timeLeft - 1);
      this.updateHeader();
      if (this.timeLeft <= 5 && this.timeLeft > 0) {
        sound.playTick(true);
      }
      if (this.timeLeft <= 0) {
        sound.playTimeUp();
        this.finishRound(true);
      }
    }, 1000);
  }

  private updateHeader(): void {
    this.timerEl.textContent = `${this.timeLeft}s`;
    const pct = Math.max(0, Math.min(100, (this.timeLeft / this.totalTime) * 100));
    this.timerFillEl.style.width = `${pct}%`;
    this.timerFillEl.classList.toggle('warn', this.timeLeft <= 10 && this.timeLeft > 5);
    this.timerFillEl.classList.toggle('urgent', this.timeLeft <= 5);

    this.streakEl.textContent = this.streak >= 2 ? `🔥 ${this.streak}x Combo` : `Streak: ${this.streak}`;
    this.streakEl.classList.toggle('hot', this.streak >= 2);
    this.scoreEl.textContent = `+${this.earnedPoints} pts`;
  }

  private renderQuestion(): void {
    if (!this.currentSet) return;
    if (this.qIdx >= this.currentSet.questions.length) {
      this.finishRound(false);
      return;
    }

    this.locked = false;
    const q = this.currentSet.questions[this.qIdx];
    const total = this.currentSet.questions.length;

    // Shuffle choice display order deterministically per question while tracking correct index
    const indexed = q.choices.map((label, idx) => ({
      label,
      isCorrect: idx === q.correctIndex,
    }));
    for (let i = indexed.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [indexed[i], indexed[j]] = [indexed[j], indexed[i]];
    }

    this.bodyEl.innerHTML = `
      <div class="trivia-q-meta">
        <span class="step-pill">Question ${this.qIdx + 1} / ${total}</span>
        <button type="button" id="trivia-skip-btn" class="trivia-skip-link">Skip to Warp →</button>
      </div>
      <div class="trivia-prompt pop-in">${q.prompt}</div>
      <div class="trivia-grid" id="trivia-grid"></div>
      <div id="trivia-feedback" class="trivia-mini-fb hidden"></div>
    `;

    document.getElementById('trivia-skip-btn')?.addEventListener('click', () => {
      sound.playClick();
      sound.stopSpeech();
      const cb = this.callbacks;
      this.stop();
      cb?.onFinish();
    });

    const grid = document.getElementById('trivia-grid')!;
    const fb = document.getElementById('trivia-feedback')!;

    indexed.forEach((choice) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'trivia-choice-btn';
      btn.textContent = choice.label;
      btn.addEventListener('click', () => {
        if (this.locked || !this.active) return;
        this.locked = true;

        if (choice.isCorrect) {
          this.correctCount++;
          this.streak++;
          this.bestStreak = Math.max(this.bestStreak, this.streak);
          const pts = 25 + (this.streak >= 2 ? this.streak * 10 : 0);
          this.earnedPoints += pts;
          this.callbacks?.onScoreDelta(pts);
          btn.classList.add('correct');
          if (this.streak >= 2) {
            sound.playCombo(this.streak);
          } else {
            sound.playCorrect();
          }
          fb.className = 'trivia-mini-fb good pop-in';
          fb.textContent = `✓ +${pts} pts! ${q.fact}`;
        } else {
          this.streak = 0;
          btn.classList.add('wrong');
          sound.playIncorrect();
          fb.className = 'trivia-mini-fb bad shake-no';
          fb.textContent = `✗ ${q.fact}`;
        }

        this.updateHeader();

        this.nextQTimeout = window.setTimeout(() => {
          this.nextQTimeout = null;
          if (!this.active) return;
          this.qIdx++;
          this.renderQuestion();
        }, 780);
      });
      grid.appendChild(btn);
    });
  }

  private finishRound(timedOut: boolean): void {
    if (this.intervalId !== null) {
      window.clearInterval(this.intervalId);
      this.intervalId = null;
    }
    if (this.nextQTimeout !== null) {
      window.clearTimeout(this.nextQTimeout);
      this.nextQTimeout = null;
    }

    const total = this.currentSet?.questions.length || 4;
    const speedBonus = !timedOut && this.timeLeft > 0 ? this.timeLeft * 3 : 0;
    if (speedBonus > 0) {
      this.earnedPoints += speedBonus;
      this.callbacks?.onScoreDelta(speedBonus);
      this.updateHeader();
    }

    const isPerfect = !timedOut && this.correctCount === total;
    const isVictory = !timedOut && this.correctCount >= Math.ceil(total / 2);

    const cheer = isPerfect
      ? 'PERFECT BLITZ! Time Drive is supercharged!'
      : isVictory
      ? 'Awesome speed! Time Drive is charged and ready!'
      : 'Time Drive charged! Ready for the next jump!';

    if (isVictory) {
      confetti.burst(isPerfect ? 'perfect' : 'normal');
      sound.playTriviaVictory(isPerfect);
    }

    sound.speak(cheer, 'CHRONO-9', 'happy', isVictory ? 540 : 80);

    const nextLabel =
      (this.currentSet?.afterDestId || 1) < 6
        ? `Engage Time Jump to Era ${(this.currentSet?.afterDestId || 1) + 1} →`
        : 'Unlock the Final Password →';

    const summaryBadge = timedOut
      ? '⏱️ Time’s Up!'
      : isPerfect
      ? '🏆 Perfect Blitz!'
      : isVictory
      ? '🎉 Blitz Victory!'
      : '⚡ Blitz Complete!';

    this.bodyEl.innerHTML = `
      <div class="trivia-summary pop-in">
        <div class="trivia-summary-badge">${summaryBadge}</div>
        <p class="trivia-cheer">${cheer}</p>
        <div class="trivia-stats-row">
          <div class="trivia-stat"><strong>${this.correctCount}/${total}</strong><span>Correct</span></div>
          <div class="trivia-stat"><strong>${this.bestStreak}x</strong><span>Best Streak</span></div>
          <div class="trivia-stat"><strong>+${this.earnedPoints}</strong><span>Bonus Pts</span></div>
        </div>
        <div class="challenge-actions" style="justify-content:center; margin-top:16px;">
          <button type="button" id="trivia-continue-btn" class="primary-btn">${nextLabel}</button>
        </div>
      </div>
    `;

    document.getElementById('trivia-continue-btn')?.addEventListener('click', () => {
      sound.playClick();
      sound.stopSpeech();
      sound.stopFigureIntro();
      const cb = this.callbacks;
      this.stop();
      cb?.onFinish();
    });
  }
}
