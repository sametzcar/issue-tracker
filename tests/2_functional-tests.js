const chaiHttp = require('chai-http');
const chai = require('chai');
const assert = chai.assert;
const server = require('../server');

chai.use(chaiHttp);

suite('Functional Tests', function() {

  // Shared id captured from a freshly created issue, reused by PUT/DELETE tests
  let testId;

  suite('POST /api/issues/{project}', function() {

    test('Create an issue with every field', function(done) {
      chai.request(server)
        .post('/api/issues/apitest')
        .send({
          issue_title: 'Title',
          issue_text: 'text',
          created_by: 'Functional Test - Every field',
          assigned_to: 'Chai and Mocha',
          status_text: 'In QA'
        })
        .end(function(err, res) {
          assert.equal(res.status, 200);
          assert.equal(res.body.issue_title, 'Title');
          assert.equal(res.body.issue_text, 'text');
          assert.equal(res.body.created_by, 'Functional Test - Every field');
          assert.equal(res.body.assigned_to, 'Chai and Mocha');
          assert.equal(res.body.status_text, 'In QA');
          assert.equal(res.body.open, true);
          assert.property(res.body, '_id');
          assert.property(res.body, 'created_on');
          assert.property(res.body, 'updated_on');
          testId = res.body._id;
          done();
        });
    });

    test('Create an issue with only required fields', function(done) {
      chai.request(server)
        .post('/api/issues/apitest')
        .send({
          issue_title: 'Title',
          issue_text: 'text',
          created_by: 'Functional Test - Required fields'
        })
        .end(function(err, res) {
          assert.equal(res.status, 200);
          assert.equal(res.body.issue_title, 'Title');
          assert.equal(res.body.issue_text, 'text');
          assert.equal(res.body.created_by, 'Functional Test - Required fields');
          assert.equal(res.body.assigned_to, '');
          assert.equal(res.body.status_text, '');
          assert.equal(res.body.open, true);
          done();
        });
    });

    test('Create an issue with missing required fields', function(done) {
      chai.request(server)
        .post('/api/issues/apitest')
        .send({
          issue_title: 'Title'
        })
        .end(function(err, res) {
          assert.equal(res.status, 200);
          assert.deepEqual(res.body, { error: 'required field(s) missing' });
          done();
        });
    });

  });

  suite('GET /api/issues/{project}', function() {

    test('View issues on a project', function(done) {
      chai.request(server)
        .get('/api/issues/apitest')
        .end(function(err, res) {
          assert.equal(res.status, 200);
          assert.isArray(res.body);
          assert.property(res.body[0], 'issue_title');
          assert.property(res.body[0], 'issue_text');
          assert.property(res.body[0], 'created_by');
          assert.property(res.body[0], 'assigned_to');
          assert.property(res.body[0], 'status_text');
          assert.property(res.body[0], 'open');
          assert.property(res.body[0], '_id');
          assert.property(res.body[0], 'created_on');
          assert.property(res.body[0], 'updated_on');
          done();
        });
    });

    test('View issues on a project with one filter', function(done) {
      chai.request(server)
        .get('/api/issues/apitest')
        .query({ created_by: 'Functional Test - Every field' })
        .end(function(err, res) {
          assert.equal(res.status, 200);
          assert.isArray(res.body);
          res.body.forEach(function(issue) {
            assert.equal(issue.created_by, 'Functional Test - Every field');
          });
          done();
        });
    });

    test('View issues on a project with multiple filters', function(done) {
      chai.request(server)
        .get('/api/issues/apitest')
        .query({ created_by: 'Functional Test - Every field', open: true })
        .end(function(err, res) {
          assert.equal(res.status, 200);
          assert.isArray(res.body);
          res.body.forEach(function(issue) {
            assert.equal(issue.created_by, 'Functional Test - Every field');
            assert.equal(issue.open, true);
          });
          done();
        });
    });

  });

  suite('PUT /api/issues/{project}', function() {

    test('Update one field on an issue', function(done) {
      chai.request(server)
        .put('/api/issues/apitest')
        .send({ _id: testId, issue_text: 'updated text' })
        .end(function(err, res) {
          assert.equal(res.status, 200);
          assert.deepEqual(res.body, { result: 'successfully updated', '_id': testId });
          done();
        });
    });

    test('Update multiple fields on an issue', function(done) {
      chai.request(server)
        .put('/api/issues/apitest')
        .send({ _id: testId, issue_title: 'new title', issue_text: 'new text' })
        .end(function(err, res) {
          assert.equal(res.status, 200);
          assert.deepEqual(res.body, { result: 'successfully updated', '_id': testId });
          done();
        });
    });

    test('Update an issue with missing _id', function(done) {
      chai.request(server)
        .put('/api/issues/apitest')
        .send({ issue_text: 'no id here' })
        .end(function(err, res) {
          assert.equal(res.status, 200);
          assert.deepEqual(res.body, { error: 'missing _id' });
          done();
        });
    });

    test('Update an issue with no fields to update', function(done) {
      chai.request(server)
        .put('/api/issues/apitest')
        .send({ _id: testId })
        .end(function(err, res) {
          assert.equal(res.status, 200);
          assert.deepEqual(res.body, { error: 'no update field(s) sent', '_id': testId });
          done();
        });
    });

    test('Update an issue with an invalid _id', function(done) {
      chai.request(server)
        .put('/api/issues/apitest')
        .send({ _id: 'invalidid123', issue_text: 'text' })
        .end(function(err, res) {
          assert.equal(res.status, 200);
          assert.deepEqual(res.body, { error: 'could not update', '_id': 'invalidid123' });
          done();
        });
    });

    test('Close an issue by setting open to false', function(done) {
      // Use an isolated project so this does not affect the apitest state
      chai.request(server)
        .post('/api/issues/closetest')
        .send({ issue_title: 'c', issue_text: 'c', created_by: 'closer' })
        .end(function(err, res) {
          let id = res.body._id;
          chai.request(server)
            .put('/api/issues/closetest')
            .send({ _id: id, open: 'false' })
            .end(function(err2, res2) {
              assert.equal(res2.status, 200);
              assert.deepEqual(res2.body, { result: 'successfully updated', '_id': id });
              chai.request(server)
                .get('/api/issues/closetest')
                .query({ _id: id })
                .end(function(err3, res3) {
                  assert.equal(res3.status, 200);
                  assert.equal(res3.body[0].open, false);
                  done();
                });
            });
        });
    });

  });

  suite('DELETE /api/issues/{project}', function() {

    test('Delete an issue', function(done) {
      chai.request(server)
        .delete('/api/issues/apitest')
        .send({ _id: testId })
        .end(function(err, res) {
          assert.equal(res.status, 200);
          assert.deepEqual(res.body, { result: 'successfully deleted', '_id': testId });
          done();
        });
    });

    test('Delete an issue with an invalid _id', function(done) {
      chai.request(server)
        .delete('/api/issues/apitest')
        .send({ _id: 'invalidid123' })
        .end(function(err, res) {
          assert.equal(res.status, 200);
          assert.deepEqual(res.body, { error: 'could not delete', '_id': 'invalidid123' });
          done();
        });
    });

    test('Delete an issue with missing _id', function(done) {
      chai.request(server)
        .delete('/api/issues/apitest')
        .send({})
        .end(function(err, res) {
          assert.equal(res.status, 200);
          assert.deepEqual(res.body, { error: 'missing _id' });
          done();
        });
    });

  });

});
