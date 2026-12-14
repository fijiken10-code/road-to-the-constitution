import { HISTORICAL_DOCUMENTS } from '../data/documents';
import type { DocId } from '../types';
import { sound } from '../audio';

export class ArchiveModal {
  private overlay: HTMLElement;
  private listEl: HTMLElement;
  private detailEl: HTMLElement;
  private countBadgeEl: HTMLElement;
  private selectedId: DocId | null = null;
  private collectedSet = new Set<DocId>();
  private isOpen = false;
  private onCloseCb?: () => void;

  constructor(onClose?: () => void) {
    this.onCloseCb = onClose;
    this.overlay = document.getElementById('archive-modal')!;
    this.listEl = document.getElementById('archive-list')!;
    this.detailEl = document.getElementById('archive-detail')!;
    this.countBadgeEl = document.getElementById('archive-modal-count')!;

    const closeBtn = document.getElementById('archive-close-btn');
    closeBtn?.addEventListener('click', () => {
      sound.playClick();
      this.close();
    });

    this.overlay.addEventListener('click', (e) => {
      if (e.target === this.overlay) {
        sound.playClick();
        this.close();
      }
    });
  }

  public getIsOpen(): boolean {
    return this.isOpen;
  }

  public open(collected: DocId[], focusDocId?: DocId): void {
    this.collectedSet = new Set(collected);
    this.isOpen = true;
    this.overlay.classList.remove('hidden');
    this.countBadgeEl.textContent = `${this.collectedSet.size} / ${HISTORICAL_DOCUMENTS.length} Collected`;

    if (focusDocId && this.collectedSet.has(focusDocId)) {
      this.selectedId = focusDocId;
    } else if (!this.selectedId || !this.collectedSet.has(this.selectedId)) {
      const firstCollected = HISTORICAL_DOCUMENTS.find((d) => this.collectedSet.has(d.id));
      this.selectedId = firstCollected ? firstCollected.id : HISTORICAL_DOCUMENTS[0].id;
    }

    this.render();
  }

  public close(): void {
    this.isOpen = false;
    this.overlay.classList.add('hidden');
    this.onCloseCb?.();
  }

  private render(): void {
    this.listEl.innerHTML = '';
    for (const doc of HISTORICAL_DOCUMENTS) {
      const unlocked = this.collectedSet.has(doc.id);
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `archive-item ${unlocked ? 'unlocked' : 'locked'} ${
        this.selectedId === doc.id ? 'active' : ''
      }`;
      btn.innerHTML = `
        <span class="archive-item-era">Dest. ${doc.destinationId}</span>
        <span class="archive-item-title">${unlocked ? doc.title : '🔒 Undiscovered Document'}</span>
        <span class="archive-item-date">${unlocked ? doc.date : 'Complete Destination ' + doc.destinationId + ' to unlock'}</span>
      `;
      btn.addEventListener('click', () => {
        sound.playParchment();
        this.selectedId = doc.id;
        this.render();
      });
      this.listEl.appendChild(btn);
    }

    const activeDoc = HISTORICAL_DOCUMENTS.find((d) => d.id === this.selectedId);
    if (!activeDoc) return;

    const unlocked = this.collectedSet.has(activeDoc.id);
    if (!unlocked) {
      this.detailEl.innerHTML = `
        <div class="archive-locked-state">
          <div class="locked-icon">🔒</div>
          <h3>Document Not Yet Discovered</h3>
          <p>Explore <strong>Destination ${activeDoc.destinationId}</strong> and investigate its historical encounters to add this foundational document to your Time-Travel Archive.</p>
        </div>
      `;
      return;
    }

    this.detailEl.innerHTML = `
      <div class="archive-parchment">
        <div class="archive-doc-header">
          <span class="archive-doc-tag">Destination ${activeDoc.destinationId} • Collected Record</span>
          <h3>${activeDoc.title}</h3>
          <div class="archive-doc-meta">
            <div><strong>Date:</strong> ${activeDoc.date}</div>
            <div><strong>Authorship / Origin:</strong> ${activeDoc.authorshipLabel}</div>
          </div>
          <p class="archive-authorship-note">${activeDoc.authorshipDetail}</p>
        </div>

        <blockquote class="archive-excerpt">
          <p>${activeDoc.excerpt}</p>
          <footer>— ${activeDoc.excerptSource}</footer>
        </blockquote>

        <div class="archive-section">
          <h4>Historical Background</h4>
          <p>${activeDoc.background}</p>
        </div>

        <div class="archive-section">
          <h4>Historical Significance</h4>
          <p>${activeDoc.significance}</p>
        </div>

        <div class="archive-section archive-connection">
          <h4>Connection to American Constitutional Government</h4>
          <p>${activeDoc.constitutionalConnection}</p>
        </div>
      </div>
    `;
  }
}
