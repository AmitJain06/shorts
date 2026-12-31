import { TestBed } from '@angular/core/testing';
import { DoodleCharacterComponent } from './doodle-character';

describe('DoodleCharacterComponent', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [DoodleCharacterComponent],
    }).compileComponents();
  });

  it('should create with default inputs', () => {
    const fixture = TestBed.createComponent(DoodleCharacterComponent);
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelector('svg')).toBeTruthy();
    expect(el.querySelector('.doodle-wrapper.anim-idle')).toBeTruthy();
  });

  it('should switch expression, emblem, and animation class via inputs', () => {
    const fixture = TestBed.createComponent(DoodleCharacterComponent);
    fixture.componentRef.setInput('expression', 'surprised');
    fixture.componentRef.setInput('emblem', 'star');
    fixture.componentRef.setInput('animation', 'jump');
    fixture.componentRef.setInput('flipX', true);
    fixture.detectChanges();

    const el = fixture.nativeElement as HTMLElement;
    const wrapper = el.querySelector('.doodle-wrapper');
    expect(wrapper?.classList.contains('anim-jump')).toBe(true);
    expect(wrapper?.classList.contains('is-flipped')).toBe(true);
    expect(el.querySelector('#emblem-container polygon')).toBeTruthy();
  });
});
