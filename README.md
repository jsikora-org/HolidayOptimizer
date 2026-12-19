# HolidayOptimizer
Simple Calendar with polish holidays to automaticaly find, select and sum holidays needed to fill all 'gaps' between weekends and holidays.
User can either manually select days and check how many free days from available is needed to have "long weekend".

Live version: https://holidays.jsikora.uk/

## Deployment

Push na `develop` → GitHub Actions (self-hosted runner w jsikora-org) buduje obraz do GHCR
i wdraża na k3s (`deployment/k8s`, namespace `holiday-optimizer`, VIP `192.168.0.81:5592`).

This project was generated with [Angular CLI](https://github.com/angular/angular-cli) version 15.0.2.

## Development server

Run `ng serve` for a dev server. Navigate to `http://localhost:4200/`. The application will automatically reload if you change any of the source files.

## Code scaffolding

Run `ng generate component component-name` to generate a new component. You can also use `ng generate directive|pipe|service|class|guard|interface|enum|module`.

## Build

Run `ng build` to build the project. The build artifacts will be stored in the `dist/` directory.

## Running unit tests

Run `ng test` to execute the unit tests via [Karma](https://karma-runner.github.io).

## Running end-to-end tests

Run `ng e2e` to execute the end-to-end tests via a platform of your choice. To use this command, you need to first add a package that implements end-to-end testing capabilities.

## Further help

To get more help on the Angular CLI use `ng help` or go check out the [Angular CLI Overview and Command Reference](https://angular.io/cli) page.
