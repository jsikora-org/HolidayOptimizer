import { Component } from '@angular/core';

@Component({
  selector: 'app-footer',
  templateUrl: './footer.component.html',
  styleUrls: ['./footer.component.css']
})
export class FooterComponent {
  // Rok liczony dynamicznie, żeby copyright nie wymagał ręcznej aktualizacji co roku.
  readonly currentYear = new Date().getFullYear();
}
