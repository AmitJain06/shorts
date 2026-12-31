import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { ScenePageComponent } from './scene';

describe('ScenePageComponent', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ScenePageComponent],
      providers: [provideRouter([])],
    }).compileComponents();
  });

  it('should create the scene page and render the character', () => {
    const fixture = TestBed.createComponent(ScenePageComponent);
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelector('app-doodle-character')).toBeTruthy();
    expect(el.querySelectorAll('.kf-marker').length).toBeGreaterThan(0);
    expect(el.querySelector('app-doodle-character-toolbar')).toBeFalsy();
  });

  it('should open character toolbar on double-click and close on close button', () => {
    const fixture = TestBed.createComponent(ScenePageComponent);
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;

    const actor = el.querySelector('.character-actor') as HTMLElement;
    actor.dispatchEvent(new MouseEvent('dblclick', { bubbles: true }));
    fixture.detectChanges();

    expect(el.querySelector('app-doodle-character-toolbar')).toBeTruthy();

    const closeBtn = el.querySelector(
      'app-doodle-character-toolbar .close-btn',
    ) as HTMLButtonElement;
    closeBtn.click();
    fixture.detectChanges();

    expect(el.querySelector('app-doodle-character-toolbar')).toBeFalsy();
  });

  it('should switch stage aspect ratio between YT Short (9:16) and YT Long (16:9)', () => {
    const fixture = TestBed.createComponent(ScenePageComponent);
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;

    const stage = el.querySelector('.stage-canvas') as HTMLElement;
    expect(stage.classList.contains('ratio-16-9')).toBe(true);

    const shortBtn = Array.from(el.querySelectorAll('.ratio-btn')).find((b) =>
      b.textContent?.includes('YT Short'),
    ) as HTMLButtonElement;
    expect(shortBtn).toBeTruthy();
    shortBtn.click();
    fixture.detectChanges();

    expect(stage.classList.contains('ratio-9-16')).toBe(true);
  });

  it('should send JSON script from the JSON tab to DoodleCharacterComponent', () => {
    const fixture = TestBed.createComponent(ScenePageComponent);
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;

    const jsonTab = Array.from(el.querySelectorAll('.tab-btn')).find((b) =>
      b.textContent?.trim() === 'JSON',
    ) as HTMLButtonElement;
    expect(jsonTab).toBeTruthy();
    jsonTab.click();
    fixture.detectChanges();

    const runBtn = Array.from(el.querySelectorAll('button')).find((b) =>
      b.textContent?.includes('Run on Character'),
    ) as HTMLButtonElement;
    expect(runBtn).toBeTruthy();
    runBtn.click();
    fixture.detectChanges();

    expect(el.querySelector('.script-player-layer .doodle-script-stage')).toBeTruthy();
    expect(el.querySelector('.doodle-script-stage')?.getAttribute('data-scene-id')).toBe('walk-smiling');
  });
});
