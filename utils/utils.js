'use strict';

const TASK_TYPES = ['task', 'restartableTask', 'dropTask', 'keepLatestTask', 'enqueueTask'];

module.exports = { hasTaskDecorator, hasTaskCallExpression };

function hasTaskDecorator(node) {
  if (!node.decorators) return false;

  return node.decorators.some(decorator => {
    let { expression } = decorator;
    if (!expression) return false;
    if (expression.type === 'Identifier' && TASK_TYPES.includes(expression.name)) return true;
    return (
      expression.type === 'CallExpression' &&
      expression.callee &&
      expression.callee.type === 'Identifier' &&
      TASK_TYPES.includes(expression.callee.name)
    );
  });
}

function hasTaskCallExpression(node) {
  return Boolean(findTaskCallExpression(node));
}

function findTaskCallExpression(node) {
  if (isTaskCallExpression(node)) {
    return node;
  }

  if (node.type === 'CallExpression' && node.callee.type === 'MemberExpression') {
    return findTaskCallExpression(node.callee.object);
  }
}

function isTaskCallExpression(node) {
  if (
    node.type !== 'CallExpression' ||
    !node.callee ||
    node.callee.type !== 'Identifier' ||
    node.callee.name !== 'task'
  ) {
    return false;
  }

  // Classic syntax: task(function*() {}).
  if (isTaskFunction(node.arguments[0])) {
    return true;
  }

  // Modern syntax: task(async () => {}), or task({ restartable: true }, async () => {})
  // and the generator equivalents with an options object.
  return Boolean(
    node.arguments[0] &&
      node.arguments[0].type === 'ObjectExpression' &&
      isTaskFunction(node.arguments[1])
  );
}

function isTaskFunction(node) {
  if (!node) {
    return false;
  }

  if (node.type === 'FunctionExpression') {
    return Boolean(node.generator || node.async);
  }

  return node.type === 'ArrowFunctionExpression' && Boolean(node.async);
}
