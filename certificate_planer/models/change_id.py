import re

from odoo import _, api, fields, models
from odoo.exceptions import UserError

ISSUE_NUMBER_PATTERN = re.compile(r"(\d+)-(\d+)")


class ChangeID(models.Model):
    _name = "certificate_planer.change_id"
    _description = "Certificate Planner Change ID"
    _order = "issue_major, issue_minor, name, id"

    # fields
    active = fields.Boolean(default=True)
    name = fields.Char(required=True, string="Title")
    sequence = fields.Integer()
    issue_major = fields.Integer(compute="_compute_issue_numbers", store=True)
    issue_minor = fields.Integer(compute="_compute_issue_numbers", store=True)

    # constraints
    _sql_constraints = [
        ("name_unique", "unique (name)", "Change ID with this Title already exists."),
    ]

    @api.depends("name")
    def _compute_issue_numbers(self):
        """Parse "Issue <major>-<minor>" so that "Issue 4-0" sorts before "Issue 10-0".
        Names without this pattern get 0 and are sorted first."""
        for record in self:
            match = ISSUE_NUMBER_PATTERN.search(record.name or "")
            record.issue_major = int(match.group(1)) if match else 0
            record.issue_minor = int(match.group(2)) if match else 0

    def unlink(self):
        if not self.env.user.has_group("certificate_planer.group_certificate_planer_administrator") and len(self) > 1:
            raise UserError(_("You cannot delete multiple documents."))
        return super().unlink()
