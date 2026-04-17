import { Component, OnInit, OnDestroy, ChangeDetectionStrategy, ChangeDetectorRef } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { CommonModule } from '@angular/common';
import { MatIconModule } from '@angular/material/icon';
import { Subscription, interval } from 'rxjs';
import { AuthService } from '@services/auth.service';
import { TicketService } from '@services/ticket.service';
import { ThemeService } from '@services/theme.service';
import { DepartmentService } from '@services/department.service';
import { Ticket, DepartmentInfo, PollingResponse } from '@models/ticket.models';
import { environment } from '@environments/environment';

import { trigger, transition, style, animate, keyframes } from '@angular/animations';

@Component({
  selector: 'app-tickets',
  imports: [CommonModule, MatIconModule],
  templateUrl: './tickets.component.html',
  styleUrl: './tickets.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  animations: [
    trigger('ticketAnimation', [
      transition('* => *', [
        animate('600ms cubic-bezier(0.23, 1, 0.32, 1)', keyframes([
          style({ opacity: 0, transform: 'scale(0.8)', offset: 0 }),
          style({ opacity: 1, transform: 'scale(1.05)', offset: 0.7 }),
          style({ opacity: 1, transform: 'scale(1)', offset: 1 })
        ]))
      ])
    ]),
    trigger('itemFadeIn', [
      transition(':enter', [
        style({ opacity: 0, transform: 'translateX(20px)' }),
        animate('400ms ease-out', style({ opacity: 1, transform: 'translateX(0)' }))
      ])
    ])
  ]
})
export class TicketsComponent implements OnInit, OnDestroy {
  currentTicket: Ticket | null = null;
  latestCalls: Ticket[] = [];
  departmentId: number = 0;
  departmentName: string = 'Cardiologia';
  departments: any[] = [];
  showDepartmentSelector: boolean = false;
  serviceName: string = '';
  logoUrl: string = 'coe.png';
  footerText: string = '';
  isBlinking: boolean = false;
  currentTime: string = '';
  voiceEnabled: boolean = true;
  private selectedVoice: SpeechSynthesisVoice | null = null;

  // Opção 2: Monitoramento de Conexão
  connectionStatus: 'online' | 'reconnecting' | 'offline' = 'online';
  private failedAttempts = 0;
  private readonly MAX_RETRY_ATTEMPTS = 3;

  private updateSubscription?: Subscription;
  private audioContext?: AudioContext;
  private timerHandle?: any;

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private authService: AuthService,
    private ticketService: TicketService,
    private themeService: ThemeService,
    private departmentService: DepartmentService,
    private cdr: ChangeDetectorRef
  ) { }

  ngOnInit(): void {
    this.checkAuthentication();
    this.loadUserData();
    this.loadRouteParams();
    this.startAutoUpdate();
    this.initializeTheme();
    this.startClock();
    this.loadVoiceSettings();
    this.initVoiceSelection();
    this.loadDepartments();
  }

  private async loadDepartments(): Promise<void> {
    try {
      this.departments = await this.departmentService.getDepartments();
      this.cdr.markForCheck();
    } catch (error) {
      console.error('Erro ao carregar setores para troca:', error);
    }
  }

  private async ensureAudioContext(): Promise<void> {
    if (!this.audioContext) {
      this.audioContext = new (window.AudioContext || (window as any).webkitAudioContext)();
    }

    if (this.audioContext.state === 'suspended') {
      await this.audioContext.resume();
    }
  }

  toggleDepartmentSelector(): void {
    this.ensureAudioContext();
    this.showDepartmentSelector = !this.showDepartmentSelector;
    this.cdr.markForCheck();
  }

  async changeDepartment(dept: any): Promise<void> {
    await this.ensureAudioContext();
    if (this.departmentId === dept.id) {
      this.showDepartmentSelector = false;
      return;
    }


    // 1. Para o polling atual
    this.stopAutoUpdate();

    // 2. Atualiza dados do setor
    this.departmentId = dept.id;
    this.departmentName = dept.description;
    this.currentTicket = null;
    this.latestCalls = [];
    this.showDepartmentSelector = false;

    // 3. Atualiza URL sem recarregar a página (opcional, para manter histórico)
    this.router.navigate([], {
      relativeTo: this.route,
      queryParams: { departmentId: this.departmentId, departmentName: this.departmentName },
      queryParamsHandling: 'merge'
    });

    // 4. Reinicia o polling para o novo setor
    this.startAutoUpdate();
    this.cdr.markForCheck();
  }

  private initVoiceSelection(): void {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;

    const updateVoices = () => {
      const voices = window.speechSynthesis.getVoices();
      if (voices.length > 0) {
        this.selectBestVoice(voices);
      }
    };

    // Alguns navegadores precisam desse evento, outros já carregam direto
    window.speechSynthesis.onvoiceschanged = updateVoices;
    updateVoices();
  }

  private selectBestVoice(voices: SpeechSynthesisVoice[]): void {
    const allVoices = voices;

    // Lista de vozes brasileiras de alta qualidade conhecidas no Edge/Chrome
    const preferredNames = [
      'Microsoft Francisca Online (Natural)',
      'Microsoft Antonio Online (Natural)',
      'Google português do Brasil',
      'Microsoft Maria',
      'Microsoft Daniel'
    ];

    // Tenta encontrar uma voz que corresponda exatamente aos nomes preferidos E seja PT-BR
    let foundVoice = null;
    for (const name of preferredNames) {
      foundVoice = allVoices.find(v => v.name.includes(name) && v.lang.toLowerCase().includes('pt'));
      if (foundVoice) break;
    }

    // Se não achou pelos nomes, tenta qualquer uma que seja explicitamente PT-BR
    if (!foundVoice) {
      foundVoice = allVoices.find(v => v.lang.toLowerCase().replace('_', '-').includes('pt-br')) ||
        allVoices.find(v => v.lang.toLowerCase().includes('pt')) ||
        allVoices[0];
    }

    this.selectedVoice = foundVoice || null;

    if (this.selectedVoice) {
      console.log('Voz selecionada (Final):', this.selectedVoice.name, this.selectedVoice.lang);
    }
  }

  private loadVoiceSettings(): void {
    const saved = localStorage.getItem('voice_enabled');
    if (saved !== null) {
      this.voiceEnabled = JSON.parse(saved);
    }
  }

  toggleVoice(): void {
    this.ensureAudioContext();
    this.voiceEnabled = !this.voiceEnabled;
    localStorage.setItem('voice_enabled', JSON.stringify(this.voiceEnabled));
    this.cdr.markForCheck();
  }

  private startClock(): void {
    const updateTime = () => {
      const now = new Date();
      this.currentTime = now.getHours().toString().padStart(2, '0') + ':' +
        now.getMinutes().toString().padStart(2, '0');
      this.cdr.markForCheck();
    };
    updateTime();
    this.timerHandle = setInterval(updateTime, 10000); // Atualiza a cada 10 seg para maior precisão
  }

  ngOnDestroy(): void {
    this.stopAutoUpdate();
    this.closeAudioContext();
    if (this.timerHandle) clearInterval(this.timerHandle);
  }

  private checkAuthentication(): void {
    const token = this.authService.getToken();
    if (!token || this.authService.isTokenExpired()) {
      this.router.navigate(['/login']);
    }
  }

  private loadUserData(): void {
    const serviceAlias = this.authService.getServiceName() || 'coe';
    this.serviceName = serviceAlias;
    this.footerText = environment.appConfig.footerText;

    const serviceLogos: { [key: string]: string } = {
      'coe': 'coe.png',
      'homolog': 'be3.png',
      'be3': 'be3.png'
    };

    const aliasKey = serviceAlias.toLowerCase();
    console.log(aliasKey);

    this.logoUrl = serviceLogos[aliasKey] || 'be3.png';
    console.log(this.logoUrl);
  }

  private loadRouteParams(): void {
    this.route.queryParams.subscribe(params => {
      if (params['departmentId']) {
        this.departmentId = parseInt(params['departmentId']);
      }
      if (params['departmentName']) {
        this.departmentName = params['departmentName'];
      }
    });
  }

  private startAutoUpdate(): void {
    this.updateSubscription = this.ticketService.startPolling(this.departmentId)
      .subscribe({
        next: (data) => {
          if (data.status === 'success') {
            this.handlePollSuccess(data);
          } else {
            this.handlePollError();
          }
        },
        error: (error) => {
          console.error('Erro crítico no polling:', error);
          this.handlePollError();
        }
      });
  }

  private handlePollSuccess(data: PollingResponse): void {
    this.failedAttempts = 0;
    this.connectionStatus = 'online';

    const hasNewTicket = this.currentTicket?.ticketCode !== data.current?.ticketCode;

    this.currentTicket = data.current;
    this.latestCalls = data.latest;

    if (hasNewTicket && data.current) {
      console.log('Nova senha detectada:', data.current.ticketCode);
      this.triggerNotification();
    }

    this.cdr.markForCheck();
  }

  private handlePollError(): void {
    this.failedAttempts++;
    console.warn('Falha na comunicação com o servidor');


    if (this.failedAttempts >= this.MAX_RETRY_ATTEMPTS) {
      this.connectionStatus = 'offline';
    } else {
      this.connectionStatus = 'reconnecting';
    }

    this.cdr.markForCheck();
  }

  private stopAutoUpdate(): void {
    if (this.updateSubscription) {
      this.updateSubscription.unsubscribe();
    }
    this.ticketService.stopPolling();
  }

  private triggerNotification(): void {
    this.isBlinking = true;
    this.cdr.markForCheck();

    setTimeout(() => {
      this.isBlinking = false;
      this.cdr.markForCheck();
    }, 3000);

    this.playNotificationSound();

    if (this.voiceEnabled && this.currentTicket) {
      setTimeout(() => {
        if (this.currentTicket) {
          this.speakTicket(this.currentTicket);
        }
      }, 800);
    }
  }

  private speakTicket(ticket: Ticket): void {
    if (!('speechSynthesis' in window)) return;

    if (!this.selectedVoice) {
      const voices = window.speechSynthesis.getVoices();
      this.selectBestVoice(voices);
    }

    window.speechSynthesis.cancel();

    const formattedCode = ticket.ticketCode.split('').join(' ');
    const message = `Senha: ${formattedCode}. ${ticket.localName}`;

    const utterance = new SpeechSynthesisUtterance(message);

    if (this.selectedVoice) {
      utterance.voice = this.selectedVoice;
    }

    utterance.lang = 'pt-BR';
    utterance.rate = 0.9;
    utterance.pitch = 1.0;
    utterance.volume = 1.0;

    window.speechSynthesis.speak(utterance);
  }

  private async playNotificationSound(): Promise<void> {
    try {
      await this.ensureAudioContext();

      if (!this.audioContext) return;

      const now = this.audioContext.currentTime;

      const playTone = (freq: number, start: number, duration: number, volume: number) => {
        const osc = this.audioContext!.createOscillator();
        const gainNode = this.audioContext!.createGain();

        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, start);

        gainNode.gain.setValueAtTime(0, start);
        gainNode.gain.linearRampToValueAtTime(volume, start + 0.1);
        gainNode.gain.exponentialRampToValueAtTime(0.01, start + duration);

        osc.connect(gainNode);
        gainNode.connect(this.audioContext!.destination);

        osc.start(start);
        osc.stop(start + duration);
      };

      // Ding-Dong (E5 -> C5) - Volume aumentado para 0.4
      playTone(659.25, now, 0.8, 0.40);       // E5 (Ding)
      playTone(523.25, now + 0.35, 1.2, 0.35); // C5 (Dong)

    } catch (synthError) {
      console.log('Audio indisponível ou bloqueado');
    }
  }

  private closeAudioContext(): void {
    if (this.audioContext && this.audioContext.state !== 'closed') {
      this.audioContext.close();
    }
  }

  trackByTicketCode(index: number, call: Ticket): string {
    return call.ticketCode;
  }

  formatCallDateTime(callDateTime?: string): string {
    if (!callDateTime) {
      return '--:--';
    }

    const callTime = new Date(callDateTime);
    const hours = callTime.getHours().toString().padStart(2, '0');
    const minutes = callTime.getMinutes().toString().padStart(2, '0');

    return `${hours}:${minutes}`;
  }

  private initializeTheme(): void {
    this.themeService.initializeTheme();
  }

  toggleFullscreen(): void {
    this.ensureAudioContext();
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen().catch(err => {
        console.error(`Error attempting to enable fullscreen: ${err.message}`);
      });
    } else {
      if (document.exitFullscreen) {
        document.exitFullscreen();
      }
    }
  }

  logout(): void {
    if (confirm('Deseja realmente sair do sistema?')) {
      this.authService.logout();
      this.router.navigate(['/login']);
    }
  }
}