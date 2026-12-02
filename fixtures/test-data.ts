export const USERS = {
  standard: { username: 'standard_user', password: 'secret_sauce' },
  locked: { username: 'locked_out_user', password: 'secret_sauce' },
  problem: { username: 'problem_user', password: 'secret_sauce' },
  performance: { username: 'performance_glitch_user', password: 'secret_sauce' },
};

export const PRODUCTS = {
  backpack: 'Sauce Labs Backpack',
  bikeLight: 'Sauce Labs Bike Light',
  boltTShirt: 'Sauce Labs Bolt T-Shirt',
  fleeceJacket: 'Sauce Labs Fleece Jacket',
};

export const CHECKOUT = {
  valid: { firstName: 'Somu', lastName: 'Tester', postalCode: '600001' },
};

export const API = {
  baseUrl: 'https://reqres.in/api',
  headers: { 'x-api-key': 'reqres-free-v1' },
  validUser: { email: 'eve.holt@reqres.in', password: 'cityslicka' },
  registerUser: { email: 'eve.holt@reqres.in', password: 'pistol' },
};
