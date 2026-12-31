import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { evaluateContainerShortAtTimeMs } from '../../models/container-water-story';
import { YtShort } from './yt-short';

describe('YtShort (LeetCode #11 Container With Most Water)', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [YtShort],
      providers: [provideRouter([])],
    }).compileComponents();
  });

  it('should create the yt-short page and render the 9:16 stage with DSA visualizers', async () => {
    const fixture = TestBed.createComponent(YtShort);
    fixture.detectChanges();
    await fixture.whenStable();

    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.querySelector('.short-frame.ratio-9-16')).toBeTruthy();
    expect(compiled.querySelector('.ratio-pill')?.textContent?.trim()).toBe('9:16');
    expect(compiled.querySelector('app-doodle-water-container')).toBeTruthy();
    expect(compiled.querySelector('app-doodle-array-strip')).toBeTruthy();
    expect(compiled.querySelector('app-doodle-formula-board')).toBeTruthy();
    expect(compiled.querySelector('app-doodle-character')).toBeTruthy();
    expect(compiled.querySelector('app-doodle-caption-banner')).toBeTruthy();
  });

  it('should evaluate all 6 acts deterministically and hit MAX = 49 with dual pointer actors in Act 5', () => {
    const hook = evaluateContainerShortAtTimeMs(2000);
    expect(hook.act.index).toBe(0);
    expect(hook.narratorFrame.state.propR).toBe('water-bucket');

    const spill = evaluateContainerShortAtTimeMs(18000);
    expect(spill.act.index).toBe(1);
    expect(spill.slantMode).toBe('spill');

    const brute = evaluateContainerShortAtTimeMs(41000);
    expect(brute.act.index).toBe(2);
    expect(brute.boardMode).toBe('brute');
    expect(brute.narratorFrame.state.expression).toBe('crying');

    const proof = evaluateContainerShortAtTimeMs(56000);
    expect(proof.act.index).toBe(3);
    expect(proof.boardMode).toBe('proof');
    expect(proof.narratorFrame.state.propR).toBe('magnifying-glass');

    const record49 = evaluateContainerShortAtTimeMs(74500);
    expect(record49.act.index).toBe(4);
    expect(record49.leftIdx).toBe(1);
    expect(record49.rightIdx).toBe(8);
    expect(record49.scoreboard?.currentArea).toBe(49);
    expect(record49.scoreboard?.maxArea).toBe(49);
    expect(record49.buddyFrame).toBeTruthy();
    expect(record49.buddyFrame?.state.propR).toBe('sign-R');

    const codeAct = evaluateContainerShortAtTimeMs(105000);
    expect(codeAct.act.index).toBe(5);
    expect(codeAct.upperView).toBe('code');
    expect(codeAct.narratorFrame.state.propL).toBe('trophy');
  });

  it('should scrub across acts, toggle ratio/theme, and open the 115s recorder dock', async () => {
    const fixture = TestBed.createComponent(YtShort);
    fixture.detectChanges();
    const compiled = fixture.nativeElement as HTMLElement;

    // Toggle 9:16 -> 9:14
    const ratioBtn = compiled.querySelector('.ratio-pill') as HTMLButtonElement;
    ratioBtn.click();
    fixture.detectChanges();
    expect(compiled.querySelector('.short-frame.ratio-9-14')).toBeTruthy();

    // Jump to Act 6 (Code view)
    const actPills = compiled.querySelectorAll('.scene-pill');
    expect(actPills.length).toBe(6);
    (actPills[5] as HTMLButtonElement).click();
    fixture.detectChanges();
    expect(compiled.querySelector('app-doodle-code-card')).toBeTruthy();

    // Open recorder dock
    const toggleBtn = compiled.querySelector('.record-toggle') as HTMLButtonElement;
    toggleBtn.click();
    fixture.detectChanges();
    await fixture.whenStable();

    expect(compiled.querySelector('.selection-box')).toBeTruthy();
    const dockText = compiled.querySelector('.recorder-dock')?.textContent || '';
    expect(dockText).toContain('30');
    expect(dockText).toContain('45');
    expect(dockText).toContain('60');
    expect(dockText).toContain('Full (115s)');
  });
});
