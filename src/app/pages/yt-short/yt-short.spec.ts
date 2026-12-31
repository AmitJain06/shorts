import { TestBed } from '@angular/core/testing';
import { YtShort } from './yt-short';

describe('YtShort', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [YtShort],
    }).compileComponents();
  });

  it('should create the yt-short page', () => {
    const fixture = TestBed.createComponent(YtShort);
    const component = fixture.componentInstance;
    expect(component).toBeTruthy();
  });

  it('should render the 9:14 animation frame', async () => {
    const fixture = TestBed.createComponent(YtShort);
    fixture.detectChanges();
    await fixture.whenStable();
    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.querySelector('.short-frame')).toBeTruthy();
    expect(compiled.querySelector('.ratio-pill')?.textContent).toContain('9:14');
  });

  it('should show 9:14 selection box and 30/45/60 FPS options when selector is toggled', async () => {
    const fixture = TestBed.createComponent(YtShort);
    fixture.detectChanges();
    const compiled = fixture.nativeElement as HTMLElement;

    const toggleBtn = compiled.querySelector('.record-toggle') as HTMLButtonElement;
    toggleBtn.click();
    fixture.detectChanges();
    await fixture.whenStable();

    expect(compiled.querySelector('.selection-box')).toBeTruthy();
    const dockText = compiled.querySelector('.recorder-dock')?.textContent || '';
    expect(dockText).toContain('30');
    expect(dockText).toContain('45');
    expect(dockText).toContain('60');
  });
});
