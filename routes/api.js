'use strict';

const crypto = require('crypto');

// In-memory store: { [project]: [ issue, issue, ... ] }
const projects = {};

function generateId() {
  // 24-char hex string, shaped like a Mongo ObjectId so unknown ids look valid
  return crypto.randomBytes(12).toString('hex');
}

module.exports = function (app) {

  app.route('/api/issues/:project')

    .get(function (req, res){
      let project = req.params.project;
      let issues = projects[project] || [];

      // Filter by any field passed as a query param
      let filters = req.query;
      issues = issues.filter(function (issue) {
        return Object.keys(filters).every(function (key) {
          if (key === 'open') {
            // open is stored as a boolean but arrives as a string
            return issue.open === (filters[key] === 'true');
          }
          return String(issue[key]) === String(filters[key]);
        });
      });

      res.json(issues);
    })

    .post(function (req, res){
      let project = req.params.project;
      let { issue_title, issue_text, created_by, assigned_to, status_text } = req.body;

      if (!issue_title || !issue_text || !created_by) {
        return res.json({ error: 'required field(s) missing' });
      }

      let now = new Date();
      let issue = {
        _id: generateId(),
        issue_title,
        issue_text,
        created_by,
        assigned_to: assigned_to || '',
        status_text: status_text || '',
        created_on: now,
        updated_on: now,
        open: true
      };

      if (!projects[project]) projects[project] = [];
      projects[project].push(issue);

      res.json(issue);
    })

    .put(function (req, res){
      let { _id, ...fields } = req.body;

      if (!_id) {
        return res.json({ error: 'missing _id' });
      }

      // Only keep fields that were actually provided (non-empty)
      let updates = {};
      Object.keys(fields).forEach(function (key) {
        if (fields[key] !== undefined && fields[key] !== '') {
          updates[key] = fields[key];
        }
      });

      if (Object.keys(updates).length === 0) {
        return res.json({ error: 'no update field(s) sent', '_id': _id });
      }

      let issues = projects[req.params.project] || [];
      let issue = issues.find(function (i) { return i._id === _id; });

      if (!issue) {
        return res.json({ error: 'could not update', '_id': _id });
      }

      if (updates.open !== undefined) {
        updates.open = !(updates.open === 'false' || updates.open === false);
      }

      Object.assign(issue, updates);
      issue.updated_on = new Date();

      res.json({ result: 'successfully updated', '_id': _id });
    })

    .delete(function (req, res){
      let { _id } = req.body;

      if (!_id) {
        return res.json({ error: 'missing _id' });
      }

      let issues = projects[req.params.project] || [];
      let index = issues.findIndex(function (i) { return i._id === _id; });

      if (index === -1) {
        return res.json({ error: 'could not delete', '_id': _id });
      }

      issues.splice(index, 1);

      res.json({ result: 'successfully deleted', '_id': _id });
    });

};
