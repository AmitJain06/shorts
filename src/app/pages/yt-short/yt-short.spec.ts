import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { evaluateContainerShortAtTimeMs } from '../../models/container-water-story';
import { evaluateContainerShortV2AtTimeMs } from '../../models/container-water-v2-story';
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

  it('should evaluate Story V2 blueprint acts, props, and head effects without altering V1', () => {
    const hook = evaluateContainerShortV2AtTimeMs(2000);
    expect(hook.act.index).toBe(0);
    expect(hook.narratorFrame.state.headEffect).toBe('question');

    const formula = evaluateContainerShortV2AtTimeMs(29000);
    expect(formula.act.index).toBe(1);
    expect(formula.narratorFrame.state.propL).toBe('level-gauge');
    expect(formula.narratorFrame.state.propR).toBe('ruler-tape');

    const brute = evaluateContainerShortV2AtTimeMs(38000);
    expect(brute.act.index).toBe(2);
    expect(brute.narratorFrame.state.propR).toBe('stopwatch');
    expect(brute.narratorFrame.state.headEffect).toBe('sweat');

    const aha = evaluateContainerShortV2AtTimeMs(55000);
    expect(aha.act.index).toBe(3);
    expect(aha.narratorFrame.state.propR).toBe('magnifying-glass');
    expect(aha.narratorFrame.state.headEffect).toBe('lightbulb');

    const dryRun = evaluateContainerShortV2AtTimeMs(90000);
    expect(dryRun.act.index).toBe(4);
    expect(dryRun.scoreboard?.maxArea).toBe(49);

    const outro = evaluateContainerShortV2AtTimeMs(112000);
    expect(outro.act.index).toBe(5);
    expect(outro.upperView).toBe('code');
    expect(outro.narratorFrame.state.propL).toBe('trophy');
  });
});
