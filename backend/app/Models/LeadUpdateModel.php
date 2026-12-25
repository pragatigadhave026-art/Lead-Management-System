<?php

namespace App\Models;

use CodeIgniter\Model;

class LeadUpdateModel extends Model
{
    protected $table            = 'lead_updates';
    protected $primaryKey       = 'id';
    protected $useAutoIncrement = true;
    protected $returnType       = 'array';
    protected $useSoftDeletes   = false;
    protected $allowedFields    = ['lead_id', 'status_id', 'message', 'next_interaction_date', 'updated_by', 'created_at'];
    protected $useTimestamps    = false;
}
