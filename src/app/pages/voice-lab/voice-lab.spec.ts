import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { VoiceLabComponent } from './voice-lab';

describe('VoiceLabComponent', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [VoiceLabComponent],
      providers: [provideRouter([])],
    }).compileComponents();
  });

  it('should create and render Hindi/English voice options and emotion presets', () => {
    const fixture = TestBed.createComponent(VoiceLabComponent);
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;

    expect(el.querySelector('app-doodle-character')).toBeTruthy();
    expect(el.querySelectorAll('.voice-chip').length).toBeGreaterThanOrEqual(6);
    expect(el.querySelectorAll('.emotion-chip').length).toBe(8);
  });

  it('should switch emotion presets and update live rate, pitch, and dialogue text', () => {
    const fixture = TestBed.createComponent(VoiceLabComponent);
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;

    const cryingBtn = Array.from(el.querySelectorAll('.emotion-chip')).find((b) =>
      b.textContent?.includes('Crying'),
    ) as HTMLButtonElement;
    expect(cryingBtn).toBeTruthy();
    cryingBtn.click();
    fixture.detectChanges();

    expect(el.querySelector('.emotion-badge')?.textContent).toContain('Crying');
    expect(el.textContent).toContain('-10%');
    expect(el.textContent).toContain('-8Hz');
  });
});
