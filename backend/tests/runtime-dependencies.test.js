import assert from 'node:assert/strict';
import { test } from 'node:test';
import bcrypt from 'bcrypt';
import nodemailer from 'nodemailer';

test('bcrypt can verify stored hashes and create new hashes', async () => {
  const password = 'fixture-password';
  // Generated with bcrypt 5.1.1 from the synthetic password above.
  const oldHash = '$2b$04$9X1.Ytl0vJ/WfQPKgbr76.Ac7E1LfBd9scon4PmtGOIt4oKt9202C';
  assert.equal(await bcrypt.compare(password, oldHash), true);
  assert.equal(await bcrypt.compare('other-password', oldHash), false);
  const newHash = await bcrypt.hash(password, 4);
  assert.equal(await bcrypt.compare(password, newHash), true);
});

test('Nodemailer composes a reset message with the expected SMTP envelope', async () => {
  const transport = nodemailer.createTransport({ streamTransport: true, buffer: true });
  const message = await transport.sendMail({
    from: 'store@example.invalid',
    to: 'customer@example.invalid',
    subject: 'Password reset',
    html: '<p>Reset link</p>'
  });

  assert.deepEqual(message.envelope, {
    from: 'store@example.invalid',
    to: ['customer@example.invalid']
  });
  assert.match(message.message.toString(), /Subject: Password reset/);
});
