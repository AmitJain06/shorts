import { TestBed } from '@angular/core/testing';
import {
  CharacterToolbarState,
  DoodleCharacterToolbarComponent,
} from './doodle-character-toolbar';

const DEFAULT_STATE: CharacterToolbarState = {
  x: 50,
  y: 55,
  scale: 1,
  flipX: false,
  expression: 'happy',
  animation: 'idle',
  armL: 0,
  elbowL: 0,
  wristL: 0,
  armR: 0,
  elbowR: 0,
  wristR: 0,
  legL: 0,
  kneeL: 0,
  ankleL: 0,
  legR: -18,
  kneeR: 0,
  ankleR: 0,
  emblem: 'heart',
  strokeScale: 1,
  colorBase: '#fdfbf7',
  colorShade: '#f3c9a6',
  colorBlush: '#f5b89a',
  colorEmblem: '#e06558',
  strokeColor: '#1e1e1e',
  playbackSpeed: 1,
  isPlaying: false,
  speechText: '',
};

describe('DoodleCharacterToolbarComponent', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [DoodleCharacterToolbarComponent],
    }).compileComponents();
  });

  it('should render size & place controls by default and emit changes', () => {
    const fixture = TestBed.createComponent(DoodleCharacterToolbarComponent);
    fixture.componentRef.setInput('state', DEFAULT_STATE);
    fixture.detectChanges();

    const emittedScale: number[] = [];
    fixture.componentInstance.scaleChange.subscribe((v) => emittedScale.push(v));

    const el = fixture.nativeElement as HTMLElement;
    const xlBtn = Array.from(el.querySelectorAll('.tb-chip')).find((b) =>
      b.textContent?.includes('XL'),
    ) as HTMLButtonElement;
    expect(xlBtn).toBeTruthy();
    xlBtn.click();
    expect(emittedScale).toEqual([1.5]);
  });

  it('should switch to Posture and All Features tabs', () => {
    const fixture = TestBed.createComponent(DoodleCharacterToolbarComponent);
    fixture.componentRef.setInput('state', DEFAULT_STATE);
    fixture.detectChanges();

    const el = fixture.nativeElement as HTMLElement;
    const tabs = Array.from(el.querySelectorAll('.tb-tab')) as HTMLButtonElement[];
    expect(tabs.length).toBe(3);

    tabs[1].click();
    fixture.detectChanges();
    expect(el.textContent).toContain('Posture Presets');

    tabs[2].click();
    fixture.detectChanges();
    expect(el.textContent).toContain('Expression');
    expect(el.textContent).toContain('Chest Emblem');
    expect(el.textContent).toContain('Speech Bubble');
  });

  it('should emit closeToolbar when close button is clicked', () => {
    const fixture = TestBed.createComponent(DoodleCharacterToolbarComponent);
    fixture.componentRef.setInput('state', DEFAULT_STATE);
    fixture.detectChanges();

    let closed = false;
    fixture.componentInstance.closeToolbar.subscribe(() => {
      closed = true;
    });

    const closeBtn = fixture.nativeElement.querySelector(
      '.close-btn',
    ) as HTMLButtonElement;
    closeBtn.click();
    expect(closed).toBe(true);
  });
});
