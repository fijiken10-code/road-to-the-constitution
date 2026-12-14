import { SceneCanvas } from './canvasFx';
import { sound } from './audio';
import { DESTINATIONS, getDestination } from './data/destinations';
import { HISTORICAL_DOCUMENTS, getDocumentById } from './data/documents';
import { clearSave, DEFAULT_SAVE, loadSave, registerAutoSave, writeSave } from './platform';
import { ArchiveModal } from './ui/archive';
import { renderChallenge } from './ui/challenges';
import { confetti } from './ui/confetti';
import { TriviaBlitzController } from './ui/triviaBlitz';
import { WorldMapModal } from './ui/worldMap';
import type { Destination, DocId, Hotspot, SaveState, ScreenMode } from './types';

const FINAL_PASSWORD = 'WE THE PEOPLE STAND UNITED';
const INTRO_SPEECH =
  'Whoops! My memory scrambled, and we are zooming back to England in 1215! Chat with historical heroes, beat Speed Trivia, and collect 6 artifacts to unlock the 5-word password home!';

class RoadToConstitutionGame {
  private canvas: SceneCanvas;
  private archive: ArchiveModal;
  private worldMap: WorldMapModal;
  private triviaBlitz: TriviaBlitzController;
  private save: SaveState = structuredClone(DEFAULT_SAVE);
  private screen: ScreenMode = 'title';
  private activeHotspotId: string | null = null;
  private toastTimer: number | null = null;
  private warpTimeout: number | null = null;

  // Cached DOM references
  private titleScreen = document.getElementById('title-screen')!;
  private introScreen = document.getElementById('intro-screen')!;
  private warpScreen = document.getElementById('warp-screen')!;
  private finalScreen = document.getElementById('final-screen')!;
  private endingScreen = document.getElementById('ending-screen')!;
  private topHud = document.getElementById('top-hud')!;
  private destStage = document.getElementById('destination-stage')!;
  private bottomBar = document.getElementById('bottom-bar')!;
  private encounterModal = document.getElementById('encounter-modal')!;
  private encounterTitle = document.getElementById('encounter-title')!;
  private encounterSub = document.getElementById('encounter-sub')!;
  private encounterBody = document.getElementById('encounter-body')!;
  private toastBanner = document.getElementById('toast-banner')!;

  private hudDestText = document.getElementById('hud-dest-text')!;
  private hudEraPips = document.getElementById('hud-era-pips')!;
  private hudArtifactsText = document.getElementById('hud-artifacts-text')!;
  private hudScoreText = document.getElementById('hud-score-text')!;
  private hudDocsCount = document.getElementById('hud-docs-count')!;
  private voiceBtn = document.getElementById('voice-btn')!;
  private muteBtn = document.getElementById('mute-btn')!;
  private bottomDestTitle = document.getElementById('bottom-dest-title')!;
  private bottomDestSub = document.getElementById('bottom-dest-sub')!;
  private chronoBtn = document.getElementById('chrono-blunder-btn')!;
  private chronoBtnLabel = document.getElementById('chrono-btn-label')!;
  private advanceEraBtn = document.getElementById('advance-era-btn')!;
  private resumeBtn = document.getElementById('resume-game-btn')!;

  constructor() {
    const canvasEl = document.getElementById('scene-canvas') as HTMLCanvasElement;
    this.canvas = new SceneCanvas(canvasEl);
    this.canvas.preload([
      'assets/backgrounds/bg_timemachine.png',
      ...DESTINATIONS.map((d) => d.backgroundPath),
    ]);
    this.canvas.setScene('assets/backgrounds/bg_timemachine.png', 'timemachine');

    this.archive = new ArchiveModal(() => this.syncWindowState());
    this.worldMap = new WorldMapModal({
      onClose: () => this.syncWindowState(),
      onTravel: (destId) => this.enterDestination(destId, true),
    });
    this.triviaBlitz = new TriviaBlitzController();

    this.bindUI();
    this.exposeWindowHandle();
    this.hydrateSave();
    this.syncWindowState();
  }

  private async hydrateSave(): Promise<void> {
    const loaded = await loadSave();
    this.save = loaded;
    sound.setMuted(this.save.muted);
    sound.setVoiceEnabled(this.save.voiceEnabled);
    this.updateMuteButton();
    this.updateVoiceButton();

    const hasProgress =
      this.save.completedHotspots.length > 0 ||
      this.save.currentDestination > 1 ||
      this.save.earnedArtifacts.length > 0;

    if (hasProgress && this.screen === 'title') {
      this.resumeBtn.classList.remove('hidden');
      this.resumeBtn.textContent = `Continue Journey (Era ${this.save.currentDestination}/6)`;
    }

    registerAutoSave(() => this.save);
    this.syncWindowState();
  }

  private persist(): void {
    writeSave(this.save).catch(() => {});
  }

  private bindUI(): void {
    const unlockOnce = () => {
      sound.unlock();
      window.removeEventListener('pointerdown', unlockOnce);
      window.removeEventListener('keydown', unlockOnce);
    };
    window.addEventListener('pointerdown', unlockOnce, { passive: true });
    window.addEventListener('keydown', unlockOnce, { passive: true });

    document.getElementById('start-game-btn')?.addEventListener('click', () => {
      sound.unlock();
      sound.playTimeWarp();
      this.save = {
        ...structuredClone(DEFAULT_SAVE),
        muted: sound.isMuted(),
        voiceEnabled: sound.isVoiceEnabled(),
      };
      clearSave().catch(() => {});
      this.showScreen('intro');
      sound.speak(INTRO_SPEECH, 'CHRONO-9', 'briefing', 260);
    });

    this.resumeBtn.addEventListener('click', () => {
      sound.unlock();
      sound.playClick();
      if (this.save.earnedArtifacts.length >= 6 && !this.save.gameCompleted) {
        this.openFinalChallenge();
      } else {
        this.enterDestination(this.save.currentDestination, false);
      }
    });

    document.getElementById('begin-era1-btn')?.addEventListener('click', () => {
      sound.unlock();
      sound.stopSpeech();
      this.enterDestination(1, true);
    });

    document.getElementById('open-map-btn')?.addEventListener('click', () => {
      sound.unlock();
      sound.stopSpeech();
      this.hideToast();
      if (this.archive.getIsOpen()) this.archive.close();
      this.worldMap.open(this.save);
      this.syncWindowState();
    });

    document.getElementById('open-archive-btn')?.addEventListener('click', () => {
      sound.playParchment();
      sound.stopSpeech();
      this.hideToast();
      if (this.worldMap.getIsOpen()) this.worldMap.close();
      this.archive.open(this.save.collectedDocs);
      this.syncWindowState();
    });

    this.voiceBtn.addEventListener('click', () => {
      sound.unlock();
      const next = !sound.isVoiceEnabled();
      sound.setVoiceEnabled(next);
      this.save.voiceEnabled = next;
      this.updateVoiceButton();
      this.persist();
      sound.playClick();
      if (next) {
        sound.speak('Voices on! CHRONO-9 ready!', 'CHRONO-9', 'happy', 40);
      }
      this.syncWindowState();
    });

    this.muteBtn.addEventListener('click', () => {
      sound.unlock();
      const next = !sound.isMuted();
      sound.setMuted(next);
      this.save.muted = next;
      this.updateMuteButton();
      this.persist();
      if (!next) sound.playClick();
    });

    this.chronoBtn.addEventListener('click', () => {
      this.openChronoBlunderModal(getDestination(this.save.currentDestination));
    });

    this.advanceEraBtn.addEventListener('click', () => {
      const dest = getDestination(this.save.currentDestination);
      if (!this.isDestinationComplete(dest)) return;
      this.startTriviaTransition(dest.id);
    });

    document.getElementById('encounter-close-btn')?.addEventListener('click', () => {
      sound.playClick();
      this.closeEncounterModal();
    });

    document.getElementById('submit-password-btn')?.addEventListener('click', () => {
      this.checkFinalPassword();
    });

    document.getElementById('final-password-input')?.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        this.checkFinalPassword();
      }
    });

    document.getElementById('final-map-btn')?.addEventListener('click', () => {
      sound.unlock();
      sound.stopSpeech();
      if (this.archive.getIsOpen()) this.archive.close();
      this.worldMap.open(this.save);
      this.syncWindowState();
    });

    document.getElementById('final-archive-btn')?.addEventListener('click', () => {
      sound.playParchment();
      sound.stopSpeech();
      if (this.worldMap.getIsOpen()) this.worldMap.close();
      this.archive.open(this.save.collectedDocs);
      this.syncWindowState();
    });

    document.getElementById('ending-archive-btn')?.addEventListener('click', () => {
      sound.playParchment();
      sound.stopSpeech();
      if (this.worldMap.getIsOpen()) this.worldMap.close();
      this.archive.open(this.save.collectedDocs);
      this.syncWindowState();
    });

    document.getElementById('play-again-btn')?.addEventListener('click', () => {
      sound.playTimeWarp();
      this.save = {
        ...structuredClone(DEFAULT_SAVE),
        muted: sound.isMuted(),
        voiceEnabled: sound.isVoiceEnabled(),
      };
      clearSave().catch(() => {});
      this.resumeBtn.classList.add('hidden');
      this.showScreen('intro');
      sound.speak(INTRO_SPEECH, 'CHRONO-9', 'briefing', 260);
    });

    window.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        if (this.worldMap.getIsOpen()) {
          this.worldMap.close();
        } else if (this.archive.getIsOpen()) {
          this.archive.close();
        } else if (!this.encounterModal.classList.contains('hidden')) {
          this.closeEncounterModal();
        }
      }
    });
  }

  private updateVoiceButton(): void {
    const on = sound.isVoiceEnabled();
    this.voiceBtn.textContent = on ? '🗣️ Voice On' : '🔇 Voice Off';
    this.voiceBtn.classList.toggle('voice-on', on);
    this.voiceBtn.classList.toggle('voice-off', !on);
  }

  private updateMuteButton(): void {
    this.muteBtn.textContent = sound.isMuted() ? '🔇 Muted' : '🔊 Sound On';
  }

  private showScreen(mode: ScreenMode): void {
    sound.stopSpeech();
    if (mode !== 'trivia') {
      this.triviaBlitz.stop();
    }
    this.screen = mode;
    this.titleScreen.classList.toggle('hidden', mode !== 'title');
    this.introScreen.classList.toggle('hidden', mode !== 'intro');
    this.warpScreen.classList.toggle('hidden', mode !== 'warp');
    this.finalScreen.classList.toggle('hidden', mode !== 'final_challenge');
    this.endingScreen.classList.toggle('hidden', mode !== 'ending');

    const inDest = mode === 'destination';
    this.topHud.classList.toggle('hidden', !inDest && mode !== 'final_challenge' && mode !== 'trivia');
    this.destStage.classList.toggle('hidden', !inDest);
    this.bottomBar.classList.toggle('hidden', !inDest);

    if (mode === 'title' || mode === 'intro' || mode === 'final_challenge' || mode === 'ending') {
      this.canvas.setScene('assets/backgrounds/bg_timemachine.png', 'timemachine');
      this.canvas.setWarp(false);
    }

    this.syncWindowState();
  }

  private startTriviaTransition(completedDestId: number): void {
    this.closeEncounterModal();
    if (this.worldMap.getIsOpen()) this.worldMap.close();
    if (this.archive.getIsOpen()) this.archive.close();

    this.showScreen('trivia');
    this.canvas.setWarp(true);

    this.triviaBlitz.start(completedDestId, {
      onScoreDelta: (pts) => {
        this.save.score += pts;
        this.hudScoreText.textContent = `${this.save.score}`;
        this.persist();
        this.syncWindowState();
      },
      onFinish: () => {
        this.canvas.setWarp(false);
        if (completedDestId < 6) {
          this.enterDestination(completedDestId + 1, true);
        } else {
          this.openFinalChallenge();
        }
      },
    });

    this.syncWindowState();
  }

  private enterDestination(destId: number, withWarp: boolean): void {
    const dest = getDestination(destId);
    this.save.currentDestination = dest.id;
    this.closeEncounterModal();
    if (this.worldMap.getIsOpen()) this.worldMap.close();
    this.persist();

    if (withWarp) {
      if (this.warpTimeout !== null) {
        window.clearTimeout(this.warpTimeout);
      }
      sound.playTimeWarp();
      const warpTitle = document.getElementById('warp-title')!;
      const warpSub = document.getElementById('warp-sub')!;
      warpTitle.textContent = `Destination ${dest.id}: ${dest.locationTitle}`;
      warpSub.textContent = `${dest.subtitle} — Locking onto ${dest.yearLabel}...`;
      this.showScreen('warp');
      this.canvas.setWarp(true);

      this.warpTimeout = window.setTimeout(() => {
        this.warpTimeout = null;
        this.canvas.setWarp(false);
        this.canvas.setScene(dest.backgroundPath, dest.atmosphere);
        this.showScreen('destination');
        this.renderDestination(dest);
        sound.speak(dest.arrivalNarrative, 'CHRONO-9', 'briefing', 120);
      }, 900);
    } else {
      this.canvas.setWarp(false);
      this.canvas.setScene(dest.backgroundPath, dest.atmosphere);
      this.showScreen('destination');
      this.renderDestination(dest);
    }
  }

  private isDestinationComplete(dest: Destination): boolean {
    return dest.hotspots.every((h) => this.save.completedHotspots.includes(h.id));
  }

  private renderHud(dest: Destination): void {
    this.hudDestText.textContent = `${dest.id}/6 (${dest.yearLabel})`;
    this.hudArtifactsText.textContent = `${this.save.earnedArtifacts.length}/6`;
    this.hudScoreText.textContent = `${this.save.score}`;
    this.hudDocsCount.textContent = `${this.save.collectedDocs.length}`;

    this.hudEraPips.innerHTML = '';
    for (let i = 1; i <= 6; i++) {
      const pip = document.createElement('span');
      pip.className = 'era-pip';
      if (this.save.earnedArtifacts.includes(i)) {
        pip.classList.add('done');
      }
      if (i === dest.id) {
        pip.classList.add('current');
      }
      pip.title = `Destination ${i}: ${getDestination(i).locationTitle}`;
      this.hudEraPips.appendChild(pip);
    }
  }

  private renderDestination(dest: Destination): void {
    this.renderHud(dest);

    const completedCount = dest.hotspots.filter((h) =>
      this.save.completedHotspots.includes(h.id)
    ).length;
    const allDone = completedCount === dest.hotspots.length;

    this.bottomDestTitle.textContent = `Era ${dest.id}: ${dest.locationTitle} — ${dest.subtitle}`;
    this.bottomDestSub.textContent = allDone
      ? `Era complete! Artifact earned: ${dest.artifactName}. Ready for Speed Trivia!`
      : `${dest.arrivalNarrative} (${completedCount}/${dest.hotspots.length} done)`;

    const blunderFixed = this.save.correctedBlunders.includes(dest.id);
    this.chronoBtnLabel.textContent = blunderFixed
      ? 'CHRONO-9 Fixed ✓'
      : 'Fix CHRONO-9 Glitch!';

    this.advanceEraBtn.classList.toggle('hidden', !allDone);
    if (allDone) {
      this.advanceEraBtn.textContent =
        dest.id < 6
          ? `Speed Trivia → Era ${dest.id + 1} ⚡`
          : 'Final Trivia → Return Home ⚡';
    }

    // Render interactive scene hotspots
    this.destStage.innerHTML = '';
    dest.hotspots.forEach((h) => {
      const done = this.save.completedHotspots.includes(h.id);
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `hotspot-marker ${done ? 'completed' : ''}`;
      btn.style.left = `${h.xPercent}%`;
      btn.style.top = `${h.yPercent}%`;
      btn.setAttribute('data-hotspot-id', h.id);
      btn.innerHTML = `
        <span class="hotspot-icon">${done ? '✓' : h.icon}</span>
        <span>${h.shortLabel}</span>
      `;
      btn.addEventListener('click', () => {
        sound.unlock();
        this.openHotspot(dest, h);
      });
      this.destStage.appendChild(btn);
    });

    this.syncWindowState();
  }

  private openChronoBlunderModal(dest: Destination): void {
    this.activeHotspotId = `chrono_blunder_${dest.id}`;
    this.encounterTitle.textContent = 'CHRONO-9 Memory Glitch!';
    this.encounterSub.textContent = `Fix your onboard computer in ${dest.locationTitle}`;
    this.encounterModal.classList.remove('hidden');
    const leadMs = sound.playFigureIntro('CHRONO-9', dest.id);
    sound.speak(dest.chronoBlunder.blunderText, 'CHRONO-9', 'glitch', Math.max(80, leadMs));

    const alreadyFixed = this.save.correctedBlunders.includes(dest.id);
    let replyText = '';
    let replyOk = false;

    const draw = () => {
      this.encounterBody.innerHTML = `
        <div class="chrono-row">
          <img class="chrono-avatar" src="assets/sprites/chrono_bot.png" alt="CHRONO-9" style="width:64px;height:64px;">
          <div class="speech-bubble" style="margin:0;flex:1;">
            <strong style="color:#164e52;">CHRONO-9:</strong> ${dest.chronoBlunder.blunderText}
          </div>
          <button type="button" id="chrono-hear-btn" class="replay-voice-btn" title="Hear Voice Again">🔊 Hear</button>
        </div>
        <p class="challenge-instruction">${dest.chronoBlunder.correctionPrompt}</p>
      `;

      document.getElementById('chrono-hear-btn')?.addEventListener('click', () => {
        sound.speak(
          replyText || dest.chronoBlunder.blunderText,
          'CHRONO-9',
          replyText ? (replyOk ? 'happy' : 'oops') : 'glitch'
        );
      });

      const list = document.createElement('div');
      list.className = 'choice-list';
      dest.chronoBlunder.options.forEach((opt) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'choice-btn';
        btn.disabled = replyOk;
        btn.textContent = opt.label;
        btn.addEventListener('click', () => {
          replyText = opt.chronoReply;
          replyOk = opt.isCorrect;
          if (opt.isCorrect) {
            sound.playCorrect();
            sound.speak(opt.chronoReply, 'CHRONO-9', 'happy', 80);
            if (!this.save.correctedBlunders.includes(dest.id)) {
              this.save.correctedBlunders.push(dest.id);
              this.save.score += 40;
              this.persist();
            }
          } else {
            sound.playIncorrect();
            sound.speak(opt.chronoReply, 'CHRONO-9', 'oops', 80);
          }
          draw();
        });
        list.appendChild(btn);
      });
      this.encounterBody.appendChild(list);

      if (replyText) {
        const fb = document.createElement('div');
        fb.className = `feedback-box ${replyOk ? 'correct' : 'incorrect'}`;
        fb.innerHTML = `<strong>CHRONO-9:</strong> ${replyText}`;
        this.encounterBody.appendChild(fb);
      } else if (alreadyFixed) {
        const fb = document.createElement('div');
        fb.className = 'feedback-box correct';
        fb.textContent = 'Already fixed—replay anytime!';
        this.encounterBody.appendChild(fb);
      }

      if (replyOk) {
        const act = document.createElement('div');
        act.className = 'challenge-actions';
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'primary-btn';
        btn.textContent = 'Back to Scene ✓';
        btn.addEventListener('click', () => {
          sound.playClick();
          this.closeEncounterModal();
          this.renderDestination(dest);
        });
        act.appendChild(btn);
        this.encounterBody.appendChild(act);
      }
    };

    draw();
    this.syncWindowState();
  }

  private openHotspot(dest: Destination, hotspot: Hotspot): void {
    this.activeHotspotId = hotspot.id;
    this.encounterTitle.textContent = hotspot.title;
    this.encounterSub.textContent = `${hotspot.speakerName} • ${hotspot.speakerRole}`;
    this.encounterModal.classList.remove('hidden');

    if (hotspot.challenge.type !== 'dialogue') {
      const leadMs = sound.playFigureIntro(hotspot.speakerName, dest.id);
      if (hotspot.speakerName.toUpperCase().includes('CHRONO-9')) {
        sound.speak(
          hotspot.challenge.intro || hotspot.title,
          'CHRONO-9',
          'briefing',
          Math.max(80, leadMs)
        );
      }
    }

    renderChallenge(this.encounterBody, hotspot.challenge, {
      eraId: dest.id,
      onStingerPlayed: () => this.syncWindowState(),
      onScoreDelta: (pts) => {
        this.save.score += pts;
        this.hudScoreText.textContent = `${this.save.score}`;
      },
      onComplete: (bonus) => {
        const wasAlreadyDone = this.save.completedHotspots.includes(hotspot.id);
        if (!wasAlreadyDone) {
          this.save.completedHotspots.push(hotspot.id);
          this.save.score += bonus;
        }

        const newlyCollected: DocId[] = [];
        if (hotspot.unlocksDocs) {
          for (const docId of hotspot.unlocksDocs) {
            if (!this.save.collectedDocs.includes(docId)) {
              this.save.collectedDocs.push(docId);
              newlyCollected.push(docId);
            }
          }
        }

        if (newlyCollected.length > 0) {
          sound.playDocCollected();
          const titles = newlyCollected
            .map((id) => getDocumentById(id)?.title || id)
            .join(' & ');
          this.showToast(`📜 Added to Archive: ${titles}`);
        }

        const destNowComplete = this.isDestinationComplete(dest);
        const earnedNow = destNowComplete && !this.save.earnedArtifacts.includes(dest.id);
        if (earnedNow) {
          this.save.earnedArtifacts.push(dest.id);
          this.save.score += 100;
        }

        this.persist();
        this.renderDestination(dest);

        if (earnedNow) {
          this.showArtifactModal(dest);
        } else {
          this.closeEncounterModal();
        }
      },
    });

    this.syncWindowState();
  }

  private showArtifactModal(dest: Destination): void {
    sound.playArtifactFanfare();
    sound.speak(
      `Artifact earned: ${dest.artifactName}! ${dest.passwordClueReflection}`,
      'CHRONO-9',
      'clue',
      380
    );
    this.activeHotspotId = `artifact_${dest.id}`;
    this.encounterTitle.textContent = `Artifact ${dest.id} of 6 Earned!`;
    this.encounterSub.textContent = `${dest.locationTitle} Complete`;
    this.encounterModal.classList.remove('hidden');

    const nextLabel =
      dest.id < 6
        ? `Play Speed Trivia → Era ${dest.id + 1} ⚡`
        : 'Play Final Trivia → Return Home ⚡';

    this.encounterBody.innerHTML = `
      <div class="artifact-celebration">
        <img src="assets/sprites/artifact_seal.png" alt="${dest.artifactName}">
        <h3 style="margin:0 0 6px 0;font-size:24px;color:#5c3410;">${dest.artifactName}</h3>
        <p style="margin:0 0 10px 0;font-size:15.5px;">${dest.artifactDescription}</p>
        <div class="clue-word-pill">Password Clue: ${dest.passwordClueWord}</div>
        <p style="font-size:14.5px;color:#5a4633;max-width:540px;margin:0 auto 16px auto;">
          ${dest.passwordClueReflection}
        </p>
        <div class="challenge-actions" style="justify-content:center;">
          <button type="button" id="artifact-stay-btn" class="secondary-btn">Stay in Scene</button>
          <button type="button" id="artifact-advance-btn" class="primary-btn">${nextLabel}</button>
        </div>
      </div>
    `;

    document.getElementById('artifact-stay-btn')?.addEventListener('click', () => {
      sound.playClick();
      this.closeEncounterModal();
    });

    document.getElementById('artifact-advance-btn')?.addEventListener('click', () => {
      sound.playClick();
      this.closeEncounterModal();
      this.startTriviaTransition(dest.id);
    });

    this.syncWindowState();
  }

  private closeEncounterModal(): void {
    this.activeHotspotId = null;
    this.encounterModal.classList.add('hidden');
    sound.stopSpeech();
    sound.stopFigureIntro();
    this.syncWindowState();
  }

  private openFinalChallenge(): void {
    this.closeEncounterModal();
    if (this.worldMap.getIsOpen()) this.worldMap.close();
    this.showScreen('final_challenge');
    this.renderHud(getDestination(6));
    sound.speak(
      'All six eras conquered! Type your five clue words in order to head home!',
      'CHRONO-9',
      'clue',
      120
    );

    const strip = document.getElementById('final-clue-strip')!;
    strip.innerHTML = '';
    const words = ['WE', 'THE', 'PEOPLE', 'STAND', 'UNITED'];
    words.forEach((w, idx) => {
      const chip = document.createElement('span');
      chip.className = 'clue-chip';
      chip.textContent = `Artifact ${idx + 1}: ${w}`;
      strip.appendChild(chip);
    });

    const input = document.getElementById('final-password-input') as HTMLInputElement;
    const fb = document.getElementById('password-feedback')!;
    input.value = '';
    fb.classList.add('hidden');
    input.focus();
  }

  private checkFinalPassword(): void {
    const input = document.getElementById('final-password-input') as HTMLInputElement;
    const fb = document.getElementById('password-feedback')!;
    const cleaned = input.value
      .trim()
      .replace(/\s+/g, ' ')
      .toUpperCase();

    if (cleaned === FINAL_PASSWORD) {
      sound.playVictory();
      sound.speak(
        'We the People Stand United! Password unlocked! Welcome home, time traveler!',
        'CHRONO-9',
        'happy',
        420
      );
      this.save.gameCompleted = true;
      this.save.score += 250;
      this.persist();
      this.showEnding();
    } else {
      sound.playIncorrect();
      const hint =
        'Not quite! Put your five artifact clue words in order: WE THE PEOPLE STAND UNITED.';
      sound.speak(hint, 'CHRONO-9', 'oops', 100);
      fb.classList.remove('hidden', 'correct');
      fb.classList.add('incorrect');
      fb.textContent = `CHRONO-9: "${hint}"`;
    }
  }

  private showEnding(): void {
    this.showScreen('ending');
    const stats = document.getElementById('ending-stats')!;
    stats.textContent = `Final Score: ${this.save.score} • Artifacts: ${this.save.earnedArtifacts.length}/6 • Archive Docs: ${this.save.collectedDocs.length}/${HISTORICAL_DOCUMENTS.length}`;
  }

  private hideToast(): void {
    if (this.toastTimer !== null) {
      window.clearTimeout(this.toastTimer);
      this.toastTimer = null;
    }
    this.toastBanner.classList.add('hidden');
  }

  private showToast(msg: string): void {
    this.toastBanner.textContent = msg;
    this.toastBanner.classList.remove('hidden');
    if (this.toastTimer !== null) {
      window.clearTimeout(this.toastTimer);
    }
    this.toastTimer = window.setTimeout(() => {
      this.toastBanner.classList.add('hidden');
      this.toastTimer = null;
    }, 3400);
  }

  private syncWindowState(): void {
    if (!window.game) return;
    const mappedScreen =
      this.screen === 'title'
        ? 'title'
        : this.screen === 'ending'
        ? 'gameover'
        : 'playing';

    window.game.state.screen = mappedScreen;
    window.game.state.score = this.save.score;
    window.game.state.destination = this.save.currentDestination;
    window.game.state.artifacts = this.save.earnedArtifacts.length;
    window.game.state.collectedDocs = this.save.collectedDocs.length;
    window.game.state.activeHotspot = this.activeHotspotId;
    window.game.state.archiveOpen = this.archive.getIsOpen();
    window.game.state.mapOpen = this.worldMap.getIsOpen();
    window.game.state.voiceEnabled = sound.isVoiceEnabled();
    window.game.state.triviaActive = this.triviaBlitz.isActive();
    window.game.state.lastFigureStinger = sound.getLastFigureStinger();
    window.game.state.confettiActive = confetti.isActive();
    window.game.state.player = {
      destination: this.save.currentDestination,
      artifacts: this.save.earnedArtifacts.length,
      docs: this.save.collectedDocs.length,
    };
  }

  private exposeWindowHandle(): void {
    window.game = {
      state: {
        screen: 'title',
        score: 0,
        lives: 1,
        player: { destination: 1, artifacts: 0, docs: 0 },
        destination: 1,
        artifacts: 0,
        collectedDocs: 0,
        activeHotspot: null,
        archiveOpen: false,
        mapOpen: false,
        voiceEnabled: true,
        triviaActive: false,
        lastFigureStinger: null,
        confettiActive: false,
      },
      sim: (seconds: number) => {
        const steps = Math.max(1, Math.round(seconds * 30));
        const dt = seconds / steps;
        for (let i = 0; i < steps; i++) {
          this.canvas.step(dt);
          if (confetti.isActive()) {
            confetti.step(dt);
          }
        }
        this.syncWindowState();
      },
      pause: () => this.canvas.pause(),
      resume: () => this.canvas.resume(),
      jumpToDestination: (destId: number) => {
        this.enterDestination(destId, false);
      },
      openFinalChallenge: () => {
        this.openFinalChallenge();
      },
      openWorldMap: () => {
        this.worldMap.open(this.save);
        this.syncWindowState();
      },
      openTriviaBlitz: (destId: number) => {
        this.startTriviaTransition(destId);
      },
    };
  }
}

window.addEventListener('DOMContentLoaded', () => {
  new RoadToConstitutionGame();
});
