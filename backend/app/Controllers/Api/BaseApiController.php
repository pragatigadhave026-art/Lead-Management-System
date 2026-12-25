<?php

namespace App\Controllers\Api;

use CodeIgniter\Controller;
use CodeIgniter\HTTP\ResponseInterface;

abstract class BaseApiController extends Controller
{
    /**
     * Safely parse JSON request body or fall back to POST/raw input.
     *
     * @return array<string, mixed>
     */
    protected function getJsonInput(): array
    {
        $json = $this->request->getJSON(true);
        if (is_array($json)) {
            return $json;
        }

        $post = $this->request->getPost();
        if (is_array($post) && $post !== []) {
            return $post;
        }

        return [];
    }

    /**
     * @param mixed $data
     */
    protected function respondSuccess($data = null, string $message = 'Success', int $status = 200): ResponseInterface
    {
        $body = ['message' => $message];
        if ($data !== null) {
            $body['data'] = $data;
        }
        return $this->response->setStatusCode($status)->setJSON($body);
    }

    /**
     * @param array<string, string>|null $errors
     */
    protected function respondError(string $message, int $status = 400, ?array $errors = null): ResponseInterface
    {
        $body = ['message' => $message];
        if ($errors !== null && $errors !== []) {
            $body['errors'] = $errors;
        }
        return $this->response->setStatusCode($status)->setJSON($body);
    }
}
