import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { AgentStudioComponent } from './agent-studio';

describe('AgentStudioComponent', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [AgentStudioComponent],
      providers: [provideRouter([])],
    }).compileComponents();
  });

  it('should create AgentStudioComponent with prompt composer and server agent panel', () => {
    const fixture = TestBed.createComponent(AgentStudioComponent);
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;

    expect(el.textContent).toContain('AI Story Studio');
    expect(el.textContent).toContain('Story Writer');
    expect(el.textContent).toContain('Dialog Creator');
    expect(el.textContent).toContain('Server-Side Agent Files');
  });
});
