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

  it('should pivot arms and legs from every joint without visible joint circles', () => {
    const fixture = TestBed.createComponent(DoodleCharacterComponent);
    fixture.componentRef.setInput('armL', -15);
    fixture.componentRef.setInput('elbowL', 25);
    fixture.componentRef.setInput('wristL', 10);
    fixture.componentRef.setInput('armR', 10);
    fixture.componentRef.setInput('elbowR', -20);
    fixture.componentRef.setInput('wristR', -12);
    fixture.componentRef.setInput('legL', 12);
    fixture.componentRef.setInput('kneeL', 18);
    fixture.componentRef.setInput('ankleL', -8);
    fixture.componentRef.setInput('legR', -12);
    fixture.componentRef.setInput('kneeR', 14);
    fixture.componentRef.setInput('ankleR', 6);
    fixture.detectChanges();

    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelector('#arm-left-pivot')?.getAttribute('transform')).toBe('rotate(-15 161 218)');
    expect(el.querySelector('#arm-left-elbow-pivot')?.getAttribute('transform')).toBe('rotate(25 134 252)');
    expect(el.querySelector('#arm-left-wrist-pivot')?.getAttribute('transform')).toBe('rotate(10 146 288)');
    expect(el.querySelector('#arm-right-pivot')?.getAttribute('transform')).toBe('rotate(10 237 218)');
    expect(el.querySelector('#arm-right-elbow-pivot')?.getAttribute('transform')).toBe('rotate(-20 278 194)');
    expect(el.querySelector('#arm-right-wrist-pivot')?.getAttribute('transform')).toBe('rotate(-12 300 144)');
    expect(el.querySelector('#leg-left-pivot')?.getAttribute('transform')).toBe('rotate(12 174 313)');
    expect(el.querySelector('#leg-left-knee-pivot')?.getAttribute('transform')).toBe('rotate(18 172 358)');
    expect(el.querySelector('#leg-left-ankle-pivot')?.getAttribute('transform')).toBe('rotate(-8 172 402)');
    expect(el.querySelector('#leg-right-pivot')?.getAttribute('transform')).toBe('rotate(-12 224 313)');
    expect(el.querySelector('#leg-right-knee-pivot')?.getAttribute('transform')).toBe('rotate(14 236 355)');
    expect(el.querySelector('#leg-right-ankle-pivot')?.getAttribute('transform')).toBe('rotate(6 244 396)');
    expect(el.querySelectorAll('#arm-left-anim circle, #arm-right-anim circle, #leg-left-anim circle, #leg-right-anim circle').length).toBe(0);
  });
});
