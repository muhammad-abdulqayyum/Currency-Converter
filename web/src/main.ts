import { NgTemplateOutlet } from '@angular/common';
import { Component, signal } from '@angular/core';
import { bootstrapApplication } from '@angular/platform-browser';
import { FormsModule } from '@angular/forms';
import { countryCurrencies, normalizeSearch } from './country-search';
import { assets, Asset } from '../../shared/assets';
import { normalizeAmount } from '../../shared/decimal';
type CountryOption = { code: string; name: string; flag: string };
type PickerOption = Asset | CountryOption;
const palestineOption: CountryOption = { code: 'PS', name: 'Palestine', flag: 'flags/ps.svg' };
const palauOption: CountryOption = { code: 'PW', name: 'Palau', flag: 'flags/pw.svg' };
const defaultWorldOptions: PickerOption[] = [...assets.filter(asset => asset.kind === 'world'), palestineOption];
defaultWorldOptions.sort((left, right) => left.name.localeCompare(right.name, 'en'));
const searchAliases: Partial<Record<string, string>> = {
  USD: 'US Dollar',
  EUR: 'Europe',
  BTC: 'Bitcoins',
  ETH: 'Ethereums',
  XRP: 'Ripple Ripples XRPs',
  LTC: 'Litecoins',
  BCH: 'Bitcoin Cash coins',
  SAT: 'Satoshis',
};

@Component({
  selector: 'app-root', standalone: true, imports: [FormsModule, NgTemplateOutlet],
  styles: [`
    .pair { grid-template-columns: minmax(0, 1fr) 44px minmax(0, 1fr); }
    .swap { display: grid; place-items: center; width: 44px; height: 44px; padding: 0; border: 0; color: #244e43;
      background: radial-gradient(circle, white 14px, #e3e8de 14px, #e3e8de 15px, transparent 16px); }
    .convert { text-align: center; font-weight: 600; }
    .footer-credit { display: flex; flex-wrap: wrap; justify-content: flex-end; align-items: center; gap: 4px 12px; line-height: 1.6; }
    .footer-author { display: inline-flex; align-items: center; gap: 6px; }
    .footer-credit .heritage-flag { flex: none; object-fit: contain; }
    .footer-credit a { color: #244e43; white-space: nowrap; }
    @media (max-width: 600px) {
      footer { justify-content: center; }
      .footer-brand { display: none; }
      .footer-credit { justify-content: center; text-align: center; }
    }
  `],
  template: `
  <ng-template #assetIcon let-asset>
    <span class="asset-icon" [class.artwork]="asset.kind !== 'world'" aria-hidden="true">
      @if (asset.kind === 'crypto') {
        <img [src]="cryptoIcon(asset.code)" alt="">
        @if (asset.code === 'SAT' || asset.code === 'DROP') {
          <span class="crypto-unit">{{asset.code.toLowerCase()}}</span>
        }
      } @else if (asset.kind === 'metal') {
        <img [src]="'icons/' + asset.code.toLowerCase() + '.png'" alt="">
      } @else {
        @for (flag of worldIcons(asset.icon); track flag) {
          <img class="world-flag" [src]="flag" alt="">
        }
      }
    </span>
  </ng-template>
  <ng-template #assetOption let-a>
    <button type="button" class="asset" (click)="select(a.code)"><ng-container [ngTemplateOutlet]="assetIcon" [ngTemplateOutletContext]="{$implicit: a}"></ng-container><span><strong>{{a.code}}</strong><span class="asset-name">{{a.name}}{{a.kind === 'metal' ? ' · troy oz' : ''}}</span></span><span class="chevron">↗</span></button>
  </ng-template>
  <ng-template #countryGroup let-country>
    <button type="button" class="asset" (click)="toggleCountry(country)" [attr.aria-expanded]="openCountry === country">
      <span class="asset-icon" aria-hidden="true"><img class="world-flag" [src]="country.flag" alt=""></span>
      <span><strong>{{country.name}}</strong><span class="asset-name">{{openCountry === country ? 'Hide currencies' : 'Choose a currency'}}</span></span>
      <span class="chevron">{{openCountry === country ? '⌃' : '⌄'}}</span>
    </button>
  </ng-template>
  <header><a href="/" class="brand"><span class="logo">◎</span><span>UNIVERSAL<small>CURRENCY CONVERTER</small></span></a><span class="web-label">WORLD · METALS · CRYPTO</span></header>
  <main><div class="intro"><span class="eyebrow">A WORLD OF VALUE, CONNECTED</span><h1>Different currencies.<br><em>One clear conversion.</em></h1><p>Explore world currencies, precious metals and cryptocurrency in one place.</p></div>
  <section class="converter" aria-label="Currency converter"><div class="card-top"><h2>Make the connection</h2><span class="badge">REFERENCE RATES</span></div>
  <form (ngSubmit)="calculate()"><label for="amount">Amount to convert</label><div class="amount"><input id="amount" name="amount" inputmode="decimal" [(ngModel)]="amount" (ngModelChange)="invalidate()" autocomplete="off"><span>{{from}}</span></div>
  <div class="pair"><button type="button" class="asset" (click)="openPicker('from')"><ng-container [ngTemplateOutlet]="assetIcon" [ngTemplateOutletContext]="{$implicit: asset(from)}"></ng-container><span><small>FROM</small><strong>{{from}}</strong><span class="asset-name">{{asset(from).name}}</span></span><span class="chevron">⌄</span></button>
  <button type="button" class="swap" aria-label="Swap currencies" (click)="swap()">
    <svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 7h12m-3-3 3 3-3 3M16 13H4m3-3-3 3 3 3"/></svg>
  </button>
  <button type="button" class="asset" (click)="openPicker('to')"><ng-container [ngTemplateOutlet]="assetIcon" [ngTemplateOutletContext]="{$implicit: asset(to)}"></ng-container><span><small>TO</small><strong>{{to}}</strong><span class="asset-name">{{asset(to).name}}</span></span><span class="chevron">⌄</span></button></div>
  <button class="convert" type="submit" [disabled]="loading()">{{loading() ? 'Getting reference rates…' : 'Convert'}}</button></form>
  <div class="result" aria-live="polite">@if(error()){<p class="error" role="alert">{{error()}}</p>} @else if(result()){<small>{{result().amount}} {{resultUnit(result().from)}} equals</small><div class="value">{{result().result}} @if (asset(result().to).kind === 'metal') { {{resultUnit(result().to)}} } @else { <span>{{result().to}}</span> }</div>@for(q of result().quotes; track $index){<p class="quote">{{q.code}} · {{q.date}} · {{q.source}} {{q.cached ? '· cached' : ''}}</p>}} @else {<span class="result-placeholder">Your next perspective starts here.</span>}</div>
  <p class="note">Dated reference values, not live trading quotes. Metal units are troy ounces. Rates may have different effective dates; provider coverage varies.</p></section>
  <div class="features"><div><span>01</span><strong>Across borders</strong><p>World currencies in one searchable collection.</p></div><div><span>02</span><strong>Beyond currencies</strong><p>Gold, silver, platinum and palladium.</p></div><div><span>03</span><strong>Into digital</strong><p>Crypto and smaller denominations.</p></div></div>
  </main><footer>
    <div class="footer-brand">Universal Currency Converter</div>
    <div class="footer-credit"><div class="footer-author"><div>Built by Muhammad Hafiz Abdul-Qayyum</div>
      <img class="heritage-flag" src="icons/heritage_flag.png" width="28" height="19" alt="Black American Heritage Flag"></div>
      <div>
      <a href="https://www.linkedin.com/in/mabdulqayyum">LinkedIn</a> ·
      <a href="https://github.com/muhammad-abdulqayyum/Currency-Converter">GitHub</a> ·
      <a href="https://www.tiktok.com/@hafiznyc">TikTok</a> · <span>© 2026</span></div>
    </div>
  </footer>
  @if(picking()) {<div class="overlay" (click)="closePicker()"><section class="picker" role="dialog" aria-modal="true" aria-labelledby="picker-title" (click)="$event.stopPropagation()" (keydown.escape)="closePicker()"><div class="card-top"><h2 id="picker-title">Choose an asset</h2><button type="button" class="close" aria-label="Close asset picker" (click)="closePicker()">×</button></div><input class="search" aria-label="Search assets" placeholder="Search name or code…" [(ngModel)]="search" (ngModelChange)="openCountry = null"><div class="tabs">@for(k of kinds;track k){<button type="button" [class.active]="kind === k" (click)="kind=k; openCountry=null"><img class="category-icon" [src]="k === 'world' ? 'icons/category_world.png' : k === 'metal' ? 'icons/category_metals.png' : 'icons/category_crypto.png'" width="20" height="20" alt="">{{k === 'world' ? 'World' : k === 'metal' ? 'Metals' : 'Crypto'}}</button>}</div><div class="asset-list">
    @for (option of pickerOptions(); track option.code) {
      @if ('flag' in option) {
        <ng-container [ngTemplateOutlet]="countryGroup" [ngTemplateOutletContext]="{$implicit: option}"></ng-container>
      } @else {
        <ng-container [ngTemplateOutlet]="assetOption" [ngTemplateOutletContext]="{$implicit: option}"></ng-container>
      }
    } @empty {
      <p>No matching assets in this category.</p>
    }
  </div></section></div>}
  `
})
class App {
  amount='100'; from='USD'; to='EUR'; assets=assets; kinds=['world','metal','crypto']; kind='world'; search='';
  picking=signal<''|'from'|'to'>(''); loading=signal(false); error=signal(''); result=signal<any>(null); private version=0;
  worldIcons(icon: string): string[] {
    const flags = icon.match(/[\u{1F1E6}-\u{1F1FF}]{2}/gu) ?? [];
    if (!flags.length) return ['icons/category_world.png'];
    return flags.map(flag => {
      const region = Array.from(flag, letter =>
        String.fromCharCode(letter.codePointAt(0)! - 0x1F1E6 + 97)).join('');
      return 'flags/' + region + '.svg';
    });
  }
  cryptoIcon(code: string): string {
    const coin = code === 'SAT' ? 'BTC' : code === 'DROP' ? 'XRP' : code;
    return 'icons/' + coin.toLowerCase() + '.png';
  }
  asset(code:string):Asset {return assets.find(a=>a.code===code)!;}
  resultUnit(code: string): string {
    const asset = this.asset(code);
    return asset.kind === 'metal' ? `troy oz of ${asset.name}` : code;
  }
  openCountry: CountryOption | null = null;
  toggleCountry(country: CountryOption) {
    this.openCountry = this.openCountry === country ? null : country;
  }
  pickerOptions(): PickerOption[] {
    if (this.openCountry) {
      const codes = countryCurrencies(this.openCountry.code.toLowerCase());
      return [this.openCountry, ...assets.filter(asset => codes.has(asset.code))];
    }
    const query = normalizeSearch(this.search);
    const world = this.kind === 'world';
    if (world && !query) return defaultWorldOptions;
    const palestineExact = world && ['palestine', 'palestinian territories', 'ps', 'pse'].includes(query);
    const palestineMatch = palestineExact || (world && query.length >= 3 && 'palestine'.startsWith(query));
    const palauMatch = world && ((query && 'palau'.startsWith(query)) || ['pw', 'plw'].includes(query));
    if (palestineExact) return [palestineOption];
    if (palauMatch && !['p', 'pa', 'pal'].includes(query)) return [palauOption];
    const countries = world ? countryCurrencies(query, palestineMatch ? 'PS' : undefined, palauMatch ? 'PW' : undefined)
      : new Set<string>();
    return [...(palauMatch ? [palauOption] : []), ...(palestineMatch ? [palestineOption] : []),
      ...this.filteredAssets(query, countries)];
  }
  private filteredAssets(query: string, countries: Set<string>) {
    const rank = (code: string) => code.toLowerCase() === query ? 0 : countries.has(code) ? 1 : 2;
    return assets.filter(asset => asset.kind === this.kind &&
      (countries.has(asset.code) || normalizeSearch(`${asset.code} ${asset.name}`).includes(query) ||
        normalizeSearch(searchAliases[asset.code] ?? '').includes(query)))
      .sort((left, right) => rank(left.code) - rank(right.code));
  }
  invalidate(){this.version++;this.result.set(null);this.error.set('');this.loading.set(false);}
  openPicker(side:'from'|'to'){this.picking.set(side);this.kind=this.asset(this[side]).kind;this.search='';setTimeout(()=>document.querySelector<HTMLInputElement>('.search')?.focus());}
  closePicker(){this.openCountry=null;this.picking.set('');}
  select(code:string){const side=this.picking();if(side)this[side]=code;this.closePicker();this.invalidate();}
  swap(){[this.from,this.to]=[this.to,this.from];this.invalidate();}
  async calculate() {
    const version = ++this.version;
    this.error.set('');
    this.result.set(null);
    this.loading.set(false);
    try {
      const amount = normalizeAmount(this.amount);
      this.loading.set(true);
      const params = new URLSearchParams({ amount, from: this.from, to: this.to });
      const response = await fetch('/api/convert?' + params, { signal: AbortSignal.timeout(25000) });
      const body = await response.json();
      if (!response.ok) throw new Error(body.error || 'Conversion unavailable');
      if (version === this.version) this.result.set(body);
    } catch (error) {
      if (version === this.version) this.error.set(error instanceof Error ? error.message : 'Unable to connect. Please try again.');
    } finally {
      if (version === this.version) this.loading.set(false);
    }
  }
}
bootstrapApplication(App).catch(console.error);
