import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'app-about-page',
  standalone: true,
  imports: [RouterLink],
  templateUrl: './about-page.html',
})
export class AboutPage {
  readonly repositoryUrl = 'https://github.com/Frothar/biblioteczka';
}
