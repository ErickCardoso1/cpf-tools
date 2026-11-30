import random

class CPF:

    stateOrigin = {
        1: ("DF", "GO", "MS", "MT", "TO"),
        2: ("AC", "AM", "AP", "PA", "RO", "RR"),
        3: ("CE", "MA", "PI"),
        4: ("AL", "PB", "PE", "RN"),
        5: ("BA", "SE"),
        6: ("MG",),
        7: ("ES", "RJ"),
        8: ("SP",),
        9: ("PR", "SC"),
        0: ("RS",),
    }

    #Métodos Auxiliares
    def _generateNumbers(self):
        temp = [None] * 9
        for i in range(9):
            temp[i] = random.randint(0, 9)
        return temp
    def _generateDigit(self, digitPosition, cpf):
        i = 0
        digit = 0

        while i < len(cpf):
            digit += cpf[i]*digitPosition
            i += 1
            digitPosition -= 1
        digit = 0 if digit % 11 < 2 else 11 - (digit%11)
        return digit

    #Métodos Públicos
    def generate(self, state = None):
        cpf = self._generateNumbers()
        if state != None:
            for digit, states in self.stateOrigin.items():
                if state in states:
                    cpf[8] = digit

        cpf.append(self._generateDigit(10, cpf))
        cpf.append(self._generateDigit(11, cpf))

        return cpf

    def check(self, cpf):
        cpf = [int(c) for c in str(cpf) if c.isdigit()]

        if len(cpf) != 11 or len(set(cpf)) == 1:
            return False

        digitOne = int(cpf.pop(9))        
        digitTwo = int(cpf.pop(9))
        
        
        if (digitOne == self._generateDigit(10, cpf)):
             cpf.append(digitOne)
             if (digitTwo == self._generateDigit(11, cpf)):
                return True
        return False