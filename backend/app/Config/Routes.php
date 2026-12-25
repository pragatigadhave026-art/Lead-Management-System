<?php

use CodeIgniter\Router\RouteCollection;

/** @var RouteCollection $routes */
$routes->get('/', static function () {
    return service('response')->setJSON([
        'status'  => 'ok',
        'message' => 'Lead Management System API is running',
    ]);
});

// Handle CORS preflight requests for all API routes
$routes->options('api/(:any)', static function () {
    return service('response')->setStatusCode(204);
});

$routes->group('api', ['namespace' => 'App\Controllers\Api'], static function (RouteCollection $routes) {
    // Public auth route
    $routes->post('auth/login', 'AuthController::login');

    // Authenticated routes (Admin & User)
    $routes->group('', ['filter' => 'auth'], static function (RouteCollection $routes) {
        $routes->get('auth/me', 'AuthController::me');
        $routes->post('auth/logout', 'AuthController::logout');

        // Dashboard (role-scoped)
        $routes->get('dashboard', 'DashboardController::index');

        // Lead statuses (GET active for all; ?all=1 requires admin inside controller)
        $routes->get('statuses', 'StatusController::index');

        // Admin-only Lead import/export (must be declared BEFORE leads/(:num))
        $routes->group('leads', ['filter' => 'admin'], static function (RouteCollection $routes) {
            $routes->post('import', 'LeadController::import');
            $routes->get('export', 'LeadController::export');
        });

        // Leads (role & ownership enforced in controller)
        $routes->get('leads', 'LeadController::index');
        $routes->post('leads', 'LeadController::create');
        $routes->get('leads/(:num)', 'LeadController::show/$1');
        $routes->put('leads/(:num)', 'LeadController::update/$1');
        $routes->delete('leads/(:num)', 'LeadController::delete/$1');

        // Immutable follow-up history (create & read only; NO edit/delete routes)
        $routes->post('leads/(:num)/updates', 'LeadController::addUpdate/$1');

        // Admin-only routes
        $routes->group('', ['filter' => 'admin'], static function (RouteCollection $routes) {
            // User Management
            $routes->get('users', 'UserController::index');
            $routes->post('users', 'UserController::create');
            $routes->put('users/(:num)', 'UserController::update/$1');
            $routes->patch('users/(:num)/toggle', 'UserController::toggle/$1');

            // Status Management
            $routes->post('statuses', 'StatusController::create');
            $routes->put('statuses/(:num)', 'StatusController::update/$1');
            $routes->patch('statuses/(:num)/toggle', 'StatusController::toggle/$1');
            $routes->delete('statuses/(:num)', 'StatusController::delete/$1');
        });
    });
});
