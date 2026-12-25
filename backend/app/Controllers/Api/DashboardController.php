<?php

namespace App\Controllers\Api;

use App\Libraries\AuthContext;
use CodeIgniter\HTTP\ResponseInterface;

class DashboardController extends BaseApiController
{
    public function index(): ResponseInterface
    {
        $db      = db_connect();
        $isAdmin = AuthContext::isAdmin();
        $userId  = AuthContext::id();

        // 1. Total leads visible to user
        $totalBuilder = $db->table('leads');
        if (! $isAdmin) {
            $totalBuilder->where('created_by', $userId);
        }
        $totalLeads = (int) $totalBuilder->countAllResults();

        // 2. Count by status (show all active statuses + any status that has visible leads)
        $joinCondition = 'l.status_id = s.id';
        if (! $isAdmin) {
            $joinCondition .= ' AND l.created_by = ' . (int) $userId;
        }
        $statusCounts = $db->table('lead_statuses s')
            ->select('s.id, s.name, s.color, s.is_active, COUNT(l.id) AS count', false)
            ->join('leads l', $joinCondition, 'left')
            ->groupBy('s.id, s.name, s.color, s.is_active')
            ->having('s.is_active = 1 OR COUNT(l.id) > 0')
            ->orderBy('s.id', 'ASC')
            ->get()
            ->getResultArray();

        foreach ($statusCounts as &$row) {
            $row['id']        = (int) $row['id'];
            $row['is_active'] = (int) $row['is_active'];
            $row['count']     = (int) $row['count'];
        }
        unset($row);

        // 3. Upcoming follow-ups (today or future, from lead_updates)
        $today = date('Y-m-d');
        $followUpBuilder = $db->table('lead_updates u')
            ->select('u.id, u.lead_id, u.message, u.next_interaction_date, u.created_at, l.name AS lead_name, l.country_code, l.phone, s.name AS status_name, s.color AS status_color, usr.name AS updated_by_name')
            ->join('leads l', 'l.id = u.lead_id')
            ->join('lead_statuses s', 's.id = u.status_id')
            ->join('users usr', 'usr.id = u.updated_by')
            ->where('u.next_interaction_date IS NOT NULL', null, false)
            ->where('u.next_interaction_date >=', $today);

        if (! $isAdmin) {
            $followUpBuilder->where('l.created_by', $userId);
        }

        $upcomingFollowUps = $followUpBuilder
            ->orderBy('u.next_interaction_date', 'ASC')
            ->orderBy('u.id', 'DESC')
            ->limit(8)
            ->get()
            ->getResultArray();

        // 4. Recently added / updated leads
        $recentBuilder = $db->table('leads l')
            ->select('l.id, l.name, l.country_code, l.phone, l.status_id, l.created_by, l.created_at, l.updated_at, s.name AS status_name, s.color AS status_color, u.name AS creator_name')
            ->join('lead_statuses s', 's.id = l.status_id')
            ->join('users u', 'u.id = l.created_by');

        if (! $isAdmin) {
            $recentBuilder->where('l.created_by', $userId);
        }

        $recentLeads = $recentBuilder
            ->orderBy('l.updated_at', 'DESC')
            ->orderBy('l.id', 'DESC')
            ->limit(8)
            ->get()
            ->getResultArray();

        return $this->response->setStatusCode(200)->setJSON([
            'data' => [
                'total_leads'        => $totalLeads,
                'status_counts'      => $statusCounts,
                'upcoming_followups' => $upcomingFollowUps,
                'recent_leads'       => $recentLeads,
            ],
        ]);
    }
}
